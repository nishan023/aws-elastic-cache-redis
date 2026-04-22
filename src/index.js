const express = require("express");
const Redis = require("ioredis");
const db = require("./db");

const app = express();
const redis = new Redis(process.env.REDIS_URL || "dhakal-home-redis.xmdxwu.ng.0001.use1.cache.amazonaws.com:6379");

const PORT = process.env.PORT || 5000;

const CACHE_TTL = 60;

app.use(express.json());

redis.on("connect", () => console.log("Connected to Redis"));
redis.on("error", (err) => console.error("Redis error:", err));

app.get("/products", async (req, res) => {
  const { category } = req.query;
  const cacheKey = category ? `products:category:${category}` : "products:all";

  const cached = await redis.get(cacheKey);
  if (cached) {
    return res.json({ source: "cache", data: JSON.parse(cached) });
  }

  let query = "SELECT * FROM products";
  const params = [];
  if (category) {
    query += " WHERE category = ?";
    params.push(category);
  }
  query += " ORDER BY id ASC";

  const [rows] = await db.query(query, params);

  await redis.set(cacheKey, JSON.stringify(rows), "EX", CACHE_TTL);

  return res.json({ source: "db", data: rows });
});

app.get("/products/:id", async (req, res) => {
  const { id } = req.params;
  const cacheKey = `product:${id}`;

  const cached = await redis.get(cacheKey);
  if (cached) {
    await redis.incr(`product:${id}:views`);
    await redis.lpush("products:recent", id);
    await redis.ltrim("products:recent", 0, 9);
    return res.json({ source: "cache", data: JSON.parse(cached) });
  }

  const [rows] = await db.query("SELECT * FROM products WHERE id = ?", [id]);
  if (rows.length === 0) {
    return res.status(404).json({ error: "Product not found" });
  }

  const product = rows[0];

  await redis.set(cacheKey, JSON.stringify(product), "EX", CACHE_TTL);
  await redis.incr(`product:${id}:views`);
  await redis.lpush("products:recent", id);
  await redis.ltrim("products:recent", 0, 9);

  return res.json({ source: "db", data: product });
});

app.post("/products", async (req, res) => {
  const { name, description, price, stock, category } = req.body;

  if (!name || price == null) {
    return res.status(400).json({ error: "name and price are required" });
  }

  const [result] = await db.query(
    "INSERT INTO products (name, description, price, stock, category) VALUES (?, ?, ?, ?, ?)",
    [name, description || null, price, stock || 0, category || null]
  );

  await redis.del("products:all");
  if (category) {
    await redis.del(`products:category:${category}`);
  }

  const [rows] = await db.query("SELECT * FROM products WHERE id = ?", [result.insertId]);

  return res.status(201).json(rows[0]);
});

app.put("/products/:id", async (req, res) => {
  const { id } = req.params;
  const { name, description, price, stock, category } = req.body;

  const [existing] = await db.query("SELECT * FROM products WHERE id = ?", [id]);
  if (existing.length === 0) {
    return res.status(404).json({ error: "Product not found" });
  }

  const current = existing[0];

  await db.query(
    "UPDATE products SET name = ?, description = ?, price = ?, stock = ?, category = ? WHERE id = ?",
    [
      name ?? current.name,
      description ?? current.description,
      price ?? current.price,
      stock ?? current.stock,
      category ?? current.category,
      id,
    ]
  );

  await redis.del(`product:${id}`);
  await redis.del("products:all");
  await redis.del(`products:category:${current.category}`);
  if (category && category !== current.category) {
    await redis.del(`products:category:${category}`);
  }

  const [rows] = await db.query("SELECT * FROM products WHERE id = ?", [id]);

  return res.json(rows[0]);
});

app.delete("/products/:id", async (req, res) => {
  const { id } = req.params;

  const [existing] = await db.query("SELECT * FROM products WHERE id = ?", [id]);
  if (existing.length === 0) {
    return res.status(404).json({ error: "Product not found" });
  }

  const { category } = existing[0];

  await db.query("DELETE FROM products WHERE id = ?", [id]);

  await redis.del(`product:${id}`);
  await redis.del(`product:${id}:views`);
  await redis.del("products:all");
  if (category) {
    await redis.del(`products:category:${category}`);
  }

  return res.json({ message: `Product ${id} deleted` });
});

app.get("/products/:id/views", async (req, res) => {
  const { id } = req.params;
  const views = await redis.get(`product:${id}:views`);
  return res.json({ productId: parseInt(id), views: parseInt(views || "0") });
});

app.get("/recent", async (req, res) => {
  const ids = await redis.lrange("products:recent", 0, 9);

  if (ids.length === 0) {
    return res.json([]);
  }

  const placeholders = ids.map(() => "?").join(", ");
  const [rows] = await db.query(
    `SELECT * FROM products WHERE id IN (${placeholders})`,
    ids
  );

  const ordered = ids.map((id) => rows.find((r) => r.id === parseInt(id))).filter(Boolean);

  return res.json(ordered);
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
