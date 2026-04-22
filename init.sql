CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  category VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO products (name, description, price, stock, category) VALUES
  ('Mechanical Keyboard', 'Tactile switches, RGB backlight, TKL layout', 89.99, 42, 'Electronics'),
  ('USB-C Hub 7-in-1', 'HDMI 4K, 3x USB-A, SD card, 100W PD passthrough', 49.99, 120, 'Electronics'),
  ('Laptop Stand', 'Aluminium adjustable stand for laptops up to 17 inch', 34.99, 75, 'Accessories'),
  ('Wireless Mouse', 'Ergonomic design, 12 month battery life, silent clicks', 29.99, 200, 'Electronics'),
  ('Webcam 1080p', 'Built-in mic, auto light correction, plug and play', 59.99, 55, 'Electronics'),
  ('Desk Mat XL', 'Non-slip base, 90x40cm, stitched edges', 19.99, 300, 'Accessories'),
  ('Monitor Arm', 'Single arm, VESA 75/100, full motion, cable management', 44.99, 38, 'Accessories'),
  ('Blue Light Glasses', 'Anti-glare lenses, lightweight titanium frame', 24.99, 150, 'Wellness'),
  ('Cable Management Box', 'Hides power strips and cables, bamboo lid', 14.99, 250, 'Accessories'),
  ('Portable SSD 1TB', 'USB 3.2 Gen2, 1050 MB/s read, rugged aluminium case', 99.99, 60, 'Storage');
