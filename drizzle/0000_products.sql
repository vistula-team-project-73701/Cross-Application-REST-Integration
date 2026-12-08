CREATE TABLE products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 150),
  description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 2000),
  price_cents INTEGER NOT NULL CHECK (price_cents BETWEEN 0 AND 999999900),
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 0 AND 1000000)
);
