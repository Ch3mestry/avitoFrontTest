const express = require('express');
const cors = require('cors');
const { items } = require('./data');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

// Глубокое клонирование для безопасности
let db = JSON.parse(JSON.stringify(items));

// Определяет, нуждается ли объявление в доработке
function needsRevision(item) {
  if (!item.description) return true;
  const params = item.params || {};
  return Object.values(params).some(
    (v) => v === undefined || v === null || v === '',
  );
}

// GET /items — список объявлений
app.get('/items', (req, res) => {
  let result = [...db];

  // Поиск по названию
  if (req.query.q) {
    const q = req.query.q.toLowerCase();
    result = result.filter((item) => item.title.toLowerCase().includes(q));
  }

  // Фильтр по категориям
  if (req.query.categories) {
    const cats = req.query.categories.split(',');
    result = result.filter((item) => cats.includes(item.category));
  }

  // Фильтр по необходимости доработки
  if (req.query.needsRevision === 'true') {
    result = result.filter((item) => needsRevision(item));
  }

  const total = result.length;

  // Сортировка
  const sortColumn = req.query.sortColumn || 'createdAt';
  const sortDirection = req.query.sortDirection || 'desc';
  result.sort((a, b) => {
    let valA = a[sortColumn];
    let valB = b[sortColumn];
    if (typeof valA === 'string') valA = valA.toLowerCase();
    if (typeof valB === 'string') valB = valB.toLowerCase();
    if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
    if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });

  // Пагинация
  const skip = parseInt(req.query.skip) || 0;
  const limit = parseInt(req.query.limit) || 10;
  result = result.slice(skip, skip + limit);

  res.json({
    items: result.map((item) => ({
      id: item.id,
      category: item.category,
      title: item.title,
      price: item.price,
      imageUrl: item.imageUrl,
      needsRevision: needsRevision(item),
    })),
    total,
  });
});

// GET /items/:id — одно объявление
app.get('/items/:id', (req, res) => {
  const item = db.find((i) => i.id === req.params.id);
  if (!item) {
    return res.status(404).json({ error: 'Item not found' });
  }
  res.json({ ...item, needsRevision: needsRevision(item) });
});

// PUT /items/:id — обновление объявления
app.put('/items/:id', (req, res) => {
  const index = db.findIndex((i) => i.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Item not found' });
  }

  const { category, title, description, price, params } = req.body;

  if (!category || !title || price === undefined) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  db[index] = {
    ...db[index],
    category,
    title,
    description: description || '',
    price,
    params: params || {},
  };

  res.json({ ...db[index], needsRevision: needsRevision(db[index]) });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
