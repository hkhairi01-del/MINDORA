import { NextResponse } from "next/server";
import { normalizeCategory } from "@/lib/categories";

const REPO = process.env.GITHUB_REPO || "hkhairi01-del/MINDORA";
const BRANCH = "main";

function toDirectDriveUrl(raw: string): string {
  const url = raw.trim();
  const m1 = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (m1) return `https://drive.google.com/uc?export=download&id=${m1[1]}`;
  const m2 = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (m2) return `https://drive.google.com/uc?export=download&id=${m2[1]}`;
  return url;
}

function stripBase64Prefix(b64: string): string {
  return String(b64 || "").replace(/^data:[^;]+;base64,/, "").trim();
}

async function gh(path: string, token: string, init?: RequestInit) {
  const res = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`GitHub ${res.status}: ${txt}`);
  }
  return res.json();
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const adminPass = process.env.ADMIN_PASSWORD;
    const token = process.env.GITHUB_TOKEN;

    if (!adminPass || !token) {
      return NextResponse.json({ error: "Missing ADMIN_PASSWORD or GITHUB_TOKEN in Vercel" }, { status: 500 });
    }
    if (body.password !== adminPass) {
      return NextResponse.json({ error: "Wrong password" }, { status: 401 });
    }

    const id = String(body.id || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "");

    if (!id || !body.title || !body.driveUrl || !body.coverBase64) {
      return NextResponse.json({ error: "Missing required fields (id, title, driveUrl, cover)" }, { status: 400 });
    }

    const previews: string[] = Array.isArray(body.previewsBase64) ? body.previewsBase64 : [];
    const hasBackCover = Boolean(body.backCoverBase64);
    const directDriveUrl = toDirectDriveUrl(body.driveUrl);

    const refData = await gh(`/git/ref/heads/${BRANCH}`, token);
    const latestCommitSha = refData.object.sha;
    const commitData = await gh(`/git/commits/${latestCommitSha}`, token);
    const baseTreeSha = commitData.tree.sha;

    const booksFile = await gh(`/contents/src/data/books.ts?ref=${BRANCH}`, token);
    const downloadsFile = await gh(`/contents/src/server/book-downloads.ts?ref=${BRANCH}`, token);

    const booksSrc = Buffer.from(booksFile.content, "base64").toString("utf8");
    const downloadsSrc = Buffer.from(downloadsFile.content, "base64").toString("utf8");

    if (booksSrc.includes(`id: "${id}"`)) {
      return NextResponse.json({ error: `Book ID "${id}" already exists` }, { status: 400 });
    }

    const previewPaths = previews.map((_, i) => `/books/${id}/page-${i + 1}.jpg`);
    const highlights: string[] =
      Array.isArray(body.highlights) && body.highlights.length > 0
        ? body.highlights
        : [
            `${Number(body.pagesCount) || 24} printable pages`,
            'Printable 8.5" x 11" PDF',
            "Print unlimited copies",
          ];
    const keywords: string[] = Array.isArray(body.keywords)
      ? body.keywords.map((k: unknown) => String(k).trim()).filter(Boolean)
      : [];

    const newBookEntry = `  {
    id: ${JSON.stringify(id)},
    title: ${JSON.stringify(String(body.title).trim())},
    subtitle: ${JSON.stringify(String(body.subtitle || "").trim())},
    category: ${JSON.stringify(normalizeCategory(body.category, "Coloring"))},
    price: ${Number(body.price) || 8.99},
    originalPrice: ${Number(body.originalPrice) || 14.99},
    pagesCount: ${Number(body.pagesCount) || 24},
    format: FMT,
    accent: ${JSON.stringify(body.accent || "#C2410C")},
    coverImage: ${JSON.stringify(`/books/${id}/cover.jpg`)},
${hasBackCover ? `    backCoverImage: ${JSON.stringify(`/books/${id}/back-cover.jpg`)},\n` : ""}    previewPages: [
${previewPaths.map((p) => `      ${JSON.stringify(p)},`).join("\n")}
    ],
    description: ${JSON.stringify(String(body.description || "").trim())},
    highlights: [
${highlights.map((h) => `      ${JSON.stringify(h)},`).join("\n")}
    ],
    keywords: [
${keywords.map((k) => `      ${JSON.stringify(k)},`).join("\n")}
    ],
  },
];`;

    const lastBooksClose = booksSrc.lastIndexOf("];");
    if (lastBooksClose === -1) throw new Error("Could not find end of BOOKS array in src/data/books.ts");
    const updatedBooksSrc = booksSrc.slice(0, lastBooksClose) + newBookEntry + booksSrc.slice(lastBooksClose + 2);

    const lastDownloadsClose = downloadsSrc.lastIndexOf("};");
    if (lastDownloadsClose === -1) throw new Error("Could not find end of BOOK_DOWNLOADS in src/server/book-downloads.ts");
    const newDownloadEntry = `  ${JSON.stringify(id)}: ${JSON.stringify(directDriveUrl)},\n};`;
    const updatedDownloadsSrc =
      downloadsSrc.slice(0, lastDownloadsClose) + newDownloadEntry + downloadsSrc.slice(lastDownloadsClose + 2);

    const treeItems: { path: string; mode: "100644"; type: "blob"; sha: string }[] = [];

    const addBlob = async (filePath: string, content: string, encoding: "base64" | "utf-8") => {
      const blob = await gh(`/git/blobs`, token, {
        method: "POST",
        body: JSON.stringify({ content, encoding }),
      });
      treeItems.push({ path: filePath, mode: "100644", type: "blob", sha: blob.sha });
    };

    await addBlob(`public/books/${id}/cover.jpg`, stripBase64Prefix(body.coverBase64), "base64");
    if (hasBackCover) {
      await addBlob(`public/books/${id}/back-cover.jpg`, stripBase64Prefix(body.backCoverBase64), "base64");
    }
    for (let i = 0; i < previews.length; i++) {
      await addBlob(`public/books/${id}/page-${i + 1}.jpg`, stripBase64Prefix(previews[i]), "base64");
    }
    await addBlob("src/data/books.ts", updatedBooksSrc, "utf-8");
    await addBlob("src/server/book-downloads.ts", updatedDownloadsSrc, "utf-8");

    const newTree = await gh(`/git/trees`, token, {
      method: "POST",
      body: JSON.stringify({ base_tree: baseTreeSha, tree: treeItems }),
    });

    const newCommit = await gh(`/git/commits`, token, {
      method: "POST",
      body: JSON.stringify({
        message: `Add book: ${body.title}`,
        tree: newTree.sha,
        parents: [latestCommitSha],
      }),
    });

    await gh(`/git/refs/heads/${BRANCH}`, token, {
      method: "PATCH",
      body: JSON.stringify({ sha: newCommit.sha }),
    });

    return NextResponse.json({
      ok: true,
      id,
      adsLink: `https://mindora.premium-product.com/?book=${id}`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}