import "server-only"; // the build fails if any client code imports this file
// Real PDF locations, keyed by book id. Read ONLY by /api/verify-payment after Stripe confirms payment.
// Replace any "/pdfs/..." path below with your Google Drive direct-download link:
// https://drive.google.com/uc?export=download&id=YOUR_GOOGLE_DRIVE_FILE_ID
export const BOOK_DOWNLOADS: Record<string, string> = {
  "midnight-clock": "https://drive.google.com/uc?export=download&id=1GzDKbp4hKrazbxH3EjbdLU9U03ePxWyn",
  "nostalgia-coloring": "https://drive.google.com/uc?export=download&id=1unbTi9cXo7uv2kmgFY-sXgpFYbNKGJO6",
  "nostalgia-puzzle": "https://drive.google.com/uc?export=download&id=1FK-HO-L4gErvwi4bXEGYVRyeMK9LAHLE",
  "screen-free-quest": "https://drive.google.com/uc?export=download&id=1LGooo6tckBVxlU3XO2iatW6Zm5y5Bm2Z",
  "alphabet-adventure": "https://drive.google.com/uc?export=download&id=1yHtE9Iw-r_MoISTSEMbUx54PgQsZyjGO",
  "super-detective": "https://drive.google.com/uc?export=download&id=1A3yt1I-vHhlTE38RqRlW604UmfnPo1Xv",
  "the-focused-mind": "https://drive.google.com/uc?export=download&id=1mW89gAuDGJsMpM3a_29niNhKW1uqUb5R",
  "the-focused-mind-2": "https://drive.google.com/uc?export=download&id=13u0O_WDyAMeOni1L6Aek_GhIuu3B4sXL",
  "i-can-do-it": "https://drive.google.com/uc?export=download&id=1MY1m4CPbZCUt7GQdvYKBPnrL8BzMfyl6",
  "santa-christmas-cat": "https://drive.google.com/uc?export=download&id=1fQSVZKllzndQQSULYIHGJFZGhmgAhYYR",
  "christmas-tree-cat": "https://drive.google.com/uc?export=download&id=16m_j15Ou4BSuB78fevbpv8oSLOIFyk9f",
  "christmas-giftbox-cat": "https://drive.google.com/uc?export=download&id=1aqV6Sz8ZycSD6TIoeFPf7W6kMrkz00mM",
  "halloween-gnome-cats": "https://drive.google.com/uc?export=download&id=1r2usZUv7_AjfKe6v2czk8DgMvrFA-tjG",
  "fruit-cat-hat": "https://drive.google.com/uc?export=download&id=1mYLeyLhWyZSkQ7ObhMnTmm7VlJTaTk8D",
  "merry-green-elf": "https://drive.google.com/uc?export=download&id=1ocx2OKgv1-f4taKOctAtCDmGbM_tOrQz",
  "mint-sponge-buddy": "https://drive.google.com/uc?export=download&id=1mvck-aVo0FCsQ-jnrnOrEKNRVoFdOTQw",
  "chameleon-musical-toy": "https://drive.google.com/uc?export=download&id=1stS9kqaPoxQXYrmjwr9yIprtR5VttmLT",
  "rosewood-bottle-sling": "https://drive.google.com/uc?export=download&id=1Tr9LODz713XJBhtBt8BPEjeepk6eIFkR",
  "plaid-crochet-ear-warmer-pattern": "https://drive.google.com/uc?export=download&id=1Dm3KZ3OOR-kI2D9XxKwvx1SgJu2SqaEn",
  "crochet-heart-box-pattern": "https://drive.google.com/uc?export=download&id=1GOMM3nnplT-fqrWW0C5hiro-J0tFl_Iz",
  "carrot-crochet-pattern-pouch": "https://drive.google.com/uc?export=download&id=1-7vaWuWYNLiURuKy8hhaERZ53Iz7OYbR",
  "seasonal-desk-goose-wardrobe": "https://drive.google.com/uc?export=download&id=13yz280i_MDWePpFzMeLFXiZ2L8rKlEaZ",
  "blooming-flower-coaster-basket": "https://drive.google.com/uc?export=download&id=1bpD13BV9t6IADtuJm2FwC8McOE4Q2Rb4",
  "swan-pair-table-centrepiece": "https://drive.google.com/uc?export=download&id=1R7Qt_lCHlRpXp53lsaHbvb-AVv9Ai7ZC",
  "poetcore-rose-brooch-lace-collar": "https://drive.google.com/uc?export=download&id=1f0TvKRhF9cAwqclbXqBt6hm_aVHhBYFP",
  "celestial-moon-star-garland": "https://drive.google.com/uc?export=download&id=1iARJ119aVOHdDyBpCenWC5pcyZfTkg1_",
  "mushroom-cottage-keychain-trio": "https://drive.google.com/uc?export=download&id=1dZ9DiVOfbyhawW-bwTkUqick5kGSTjBl",
  "glacier-jellyfish-fidget-duo-crochet-pattern": "https://drive.google.com/uc?export=download&id=184UEDMZjFlFvUYPudUWAHMg1bLXP4GdQ",
};
