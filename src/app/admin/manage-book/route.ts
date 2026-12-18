import { NextResponse } from "next/server";
import { normalizeCategory } from "@/lib/categories";

const REPO = process.env.GITHUB_REPO || "hkhairi01-del/MINDORA";
const BRANCH = process.env.GITHUB_BRANCH || "main";

async function ghGet(path: string, token: string) {
  const res = await fetch(`https://api.github.com/repos/${REPO}/contents/${path}?ref=${BRANCH}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub GET failed (${path}): ${res.status}`);
  return res.json() as Promise<{ sha: string; content: string }>;
}

async function ghPut(path: string, contentBase64: string, message: string, token: string, sha?: string) {
  const res = await fetch(`https://api.github.com/repos/${REPO}/contents/${path}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/vnd.github+json" },
    body: JSON.stringify({ message, content: contentBase64, branch: BRANCH, ...(sha ? { sha } : {}) }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`GitHub PUT failed (${path}): ${err}`);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, password, id } = body ?? {};

    const expectedPass = process.env.ADMIN_PASSWORD;
    const token = process.env.GITHUB_TOKEN;

    if (!expectedPass || password !== expectedPass) {
      return NextResponse.json({ error: "Password ghalta." }, { status: 401 });
    }
    if (!token) {
      return NextResponse.json({ error: "GITHUB_TOKEN ma-kaynch f Vercel env variables." }, { status: 500 });
    }
    if (!id || typeof id !== "string") {
      return NextResponse.json({ error: "Book ID darouri." }, { status: 400 });
    }

    const booksPath = "src/data/books.ts";
    const downloadsPath = "src/server/book-downloads.ts";

    const booksFile = await ghGet(booksPath, token);
    if (!booksFile) return NextResponse.json({ error: "src/data/books.ts ma-t-lqach." }, { status: 404 });

    const booksSource = Buffer.from(booksFile.content, "base64").toString("utf8");

    const blockRegex = new RegExp(
      `\\n?\\s*\\{\\s*\\n\\s*id:\\s*["']${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'][\\s\\S]*?\\n\\s*\\},?`,
      "m"
    );

    if (!blockRegex.test(booksSource)) {
      return NextResponse.json({ error: `L-ktab "${id}" ma-t-lqach f books.ts.` }, { status: 404 });
    }

    if (action === "delete") {
      const updatedBooks = booksSource.replace(blockRegex, "");
      await ghPut(
        booksPath,
        Buffer.from(updatedBooks, "utf8").toString("base64"),
        `Delete book: ${id}`,
        token,
        booksFile.sha
      );

      const dlFile = await ghGet(downloadsPath, token);
      if (dlFile) {
        const dlSource = Buffer.from(dlFile.content, "base64").toString("utf8");
        const dlRegex = new RegExp(`\\n?\\s*["']?${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']?\\s*:\\s*["'][^"']*["']\\s*,?`, "m");
        const updatedDl = dlSource.replace(dlRegex, "");
        if (updatedDl !== dlSource) {
          await ghPut(
            downloadsPath,
            Buffer.from(updatedDl, "utf8").toString("base64"),
            `Remove download link for ${id}`,
            token,
            dlFile.sha
          );
        }
      }

      return NextResponse.json({ ok: true });
    }

    if (action === "edit") {
      let coverImagePath: string | null = null;
      let backCoverImagePath: string | null = null;
      let previewPagesList: string[] | null = null;

      if (body.coverBase64) {
        coverImagePath = `/books/${id}/cover.jpg`;
        const existingCover = await ghGet(`public${coverImagePath}`, token);
        await ghPut(`public${coverImagePath}`, body.coverBase64, `Update cover for ${id}`, token, existingCover?.sha);
      }

      if (body.backCoverBase64) {
        backCoverImagePath = `/books/${id}/back-cover.jpg`;
        const existingBackCover = await ghGet(`public${backCoverImagePath}`, token);
        await ghPut(`public${backCoverImagePath}`, body.backCoverBase64, `Update back cover for ${id}`, token, existingBackCover?.sha);
      }

      if (Array.isArray(body.previewsBase64) && body.previewsBase64.length > 0) {
        previewPagesList = [];
        for (let i = 0; i < body.previewsBase64.length; i++) {
          const pPath = `/books/${id}/page-${i + 1}.jpg`;
          previewPagesList.push(pPath);
          const existingPage = await ghGet(`public${pPath}`, token);
          await ghPut(`public${pPath}`, body.previewsBase64[i], `Update preview ${i + 1} for ${id}`, token, existingPage?.sha);
        }
      }

      const currentMatch = booksSource.match(blockRegex)?.[0] ?? "";
      const prevCoverMatch = currentMatch.match(/coverImage:\s*["']([^"']+)["']/);
      const prevBackCoverMatch = currentMatch.match(/backCoverImage:\s*["']([^"']+)["']/);
      const prevPreviewsMatch = currentMatch.match(/preview(?:Pages|Images):\s*\[([\s\S]*?)\]/);

      const finalCover = coverImagePath || (prevCoverMatch ? prevCoverMatch[1] : `/books/${id}/cover.jpg`);
      const finalBackCover = backCoverImagePath || (prevBackCoverMatch ? prevBackCoverMatch[1] : null);
      const finalPreviews = previewPagesList
        ? JSON.stringify(previewPagesList)
        : prevPreviewsMatch
          ? `[${prevPreviewsMatch[1]}]`
          : "[]";

      const hlArray = Array.isArray(body.highlights) ? body.highlights : [];
      const kwArray = Array.isArray(body.keywords) ? body.keywords : [];

      const updatedEntry = `  {
    id: ${JSON.stringify(id)},
    title: ${JSON.stringify(body.title)},
    subtitle: ${JSON.stringify(body.subtitle || "")},
    category: ${JSON.stringify(normalizeCategory(body.category, "Reading"))},
    price: ${Number(body.price) || 8.99},
    originalPrice: ${Number(body.originalPrice) || 14.99},
    format: "Printable PDF • 8.5\\" x 11\\"",
    pagesCount: ${Number(body.pagesCount) || 24},
    accent: ${JSON.stringify(body.accent || "#C2410C")},
    coverImage: ${JSON.stringify(finalCover)},
${finalBackCover ? `    backCoverImage: ${JSON.stringify(finalBackCover)},\n` : ""}    previewPages: ${finalPreviews},
    description: ${JSON.stringify(body.description || "")},
    highlights: ${JSON.stringify(hlArray)},
    keywords: ${JSON.stringify(kwArray)},
  },`;

      const updatedBooks = booksSource.replace(blockRegex, `\n${updatedEntry}`);
      await ghPut(
        booksPath,
        Buffer.from(updatedBooks, "utf8").toString("base64"),
        `Edit book: ${id}`,
        token,
        booksFile.sha
      );

      if (body.driveUrl) {
        const dlFile = await ghGet(downloadsPath, token);
        if (dlFile) {
          const dlSource = Buffer.from(dlFile.content, "base64").toString("utf8");
          const dlRegex = new RegExp(`(["']?${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']?\\s*:\\s*)["'][^"']*["']`, "m");
          const updatedDl = dlRegex.test(dlSource)
            ? dlSource.replace(dlRegex, `$1${JSON.stringify(body.driveUrl)}`)
            : dlSource.replace(/(\n\};?\s*)$/, `  ${JSON.stringify(id)}: ${JSON.stringify(body.driveUrl)},\n$1`);
          await ghPut(
            downloadsPath,
            Buffer.from(updatedDl, "utf8").toString("base64"),
            `Update download link for ${id}`,
            token,
            dlFile.sha
          );
        }
      }

      return NextResponse.json({
        ok: true,
        adsLink: `https://mindora.premium-product.com/?book=${encodeURIComponent(id)}`,
      });
    }

    return NextResponse.json({ error: "Action ghir ma3roufa." }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Server error" }, { status: 500 });
  }
}