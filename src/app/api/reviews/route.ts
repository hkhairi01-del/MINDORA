import { NextResponse } from "next/server";

const REPO = process.env.GITHUB_REPO || "hkhairi01-del/MINDORA";
const BRANCH = process.env.GITHUB_BRANCH || "main";
const FILE_PATH = "data/reviews.json";

type StoredReview = {
  id: string;
  bookId: string;
  name: string;
  rating: number;
  comment: string;
  date: string;
  sessionId: string;
};

async function getReviewsFile(token: string): Promise<{ sha?: string; reviews: StoredReview[] }> {
  const res = await fetch(`https://api.github.com/repos/${REPO}/contents/${FILE_PATH}?ref=${BRANCH}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
    cache: "no-store",
  });
  if (res.status === 404) return { reviews: [] };
  if (!res.ok) throw new Error("Failed to read reviews");
  const data = await res.json();
  const text = Buffer.from(data.content, "base64").toString("utf8");
  return { sha: data.sha, reviews: JSON.parse(text) };
}

export async function GET(req: Request) {
  try {
    const token = process.env.GITHUB_TOKEN;
    if (!token) return NextResponse.json({ reviews: [] });

    const { searchParams } = new URL(req.url);
    const bookId = searchParams.get("bookId");
    const { reviews } = await getReviewsFile(token);

    const filtered = (bookId ? reviews.filter((r) => r.bookId === bookId) : reviews).map(
      ({ sessionId: _s, ...pub }) => pub
    );
    return NextResponse.json({ reviews: filtered });
  } catch {
    return NextResponse.json({ reviews: [] });
  }
}

export async function POST(req: Request) {
  try {
    const { sessionId, bookId, name, rating, comment } = await req.json();
    const token = process.env.GITHUB_TOKEN;
    const stripeKey = process.env.STRIPE_SECRET_KEY;

    if (!token || !stripeKey) {
      return NextResponse.json({ error: "Server configuration missing." }, { status: 500 });
    }
    if (!sessionId || !bookId || !name?.trim() || !comment?.trim()) {
      return NextResponse.json({ error: "Please fill in your name and review." }, { status: 400 });
    }

    const stars = Math.max(1, Math.min(5, Number(rating) || 5));

    // Verify real Stripe purchase
    const stripeRes = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
      headers: { Authorization: `Bearer ${stripeKey}` },
      cache: "no-store",
    });
    if (!stripeRes.ok) {
      return NextResponse.json({ error: "Invalid purchase session." }, { status: 403 });
    }
    const session = await stripeRes.json();
    if (session.payment_status !== "paid") {
      return NextResponse.json({ error: "Only verified buyers can leave a review." }, { status: 403 });
    }

    const { sha, reviews } = await getReviewsFile(token);
    if (reviews.some((r) => r.sessionId === sessionId && r.bookId === bookId)) {
      return NextResponse.json({ error: "You already reviewed this book. Thank you!" }, { status: 409 });
    }

    const newReview: StoredReview = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      bookId: String(bookId),
      name: String(name).trim().slice(0, 60),
      rating: stars,
      comment: String(comment).trim().slice(0, 500),
      date: new Date().toISOString().slice(0, 10),
      sessionId: String(sessionId),
    };

    const updated = [newReview, ...reviews];
    const putRes = await fetch(`https://api.github.com/repos/${REPO}/contents/${FILE_PATH}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/vnd.github+json",
      },
      body: JSON.stringify({
        message: `Add verified review for ${bookId}`,
        content: Buffer.from(JSON.stringify(updated, null, 2), "utf8").toString("base64"),
        branch: BRANCH,
        ...(sha ? { sha } : {}),
      }),
    });

    if (!putRes.ok) throw new Error("Could not save review.");
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Error" }, { status: 500 });
  }
}