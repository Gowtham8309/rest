-- Add more menu items across all categories (INR pricing).
INSERT INTO public.menu_items (name, description, price, category, tags, available) VALUES
  -- Appetizers
  ('Veg Samosa', 'Crispy stuffed samosa', 60.00, 'Appetizers', ARRAY['vegetarian', 'snack'], true),
  ('Paneer Tikka', 'Grilled paneer with spices', 220.00, 'Appetizers', ARRAY['vegetarian', 'hot'], true),
  ('Chicken Tikka', 'Spiced chicken tikka', 260.00, 'Appetizers', ARRAY['hot', 'spicy'], true),
  ('French Fries', 'Golden potato fries', 140.00, 'Appetizers', ARRAY['snack'], true),
  ('Spring Rolls', 'Crispy vegetable rolls', 160.00, 'Appetizers', ARRAY['vegetarian', 'snack'], true),
  ('Crispy Corn', 'Fried corn with spices', 180.00, 'Appetizers', ARRAY['vegetarian', 'snack'], true),
  ('Chilli Paneer', 'Paneer tossed in chilli sauce', 210.00, 'Appetizers', ARRAY['vegetarian', 'spicy'], true),
  ('Chicken 65', 'Spicy fried chicken bites', 240.00, 'Appetizers', ARRAY['hot', 'spicy'], true),
  ('Veg Cutlet', 'Crispy vegetable cutlet', 120.00, 'Appetizers', ARRAY['vegetarian', 'snack'], true),

  -- Mains
  ('Veg Biryani', 'Aromatic rice with vegetables', 220.00, 'Mains', ARRAY['vegetarian', 'popular'], true),
  ('Chicken Biryani', 'Aromatic rice with chicken', 280.00, 'Mains', ARRAY['signature', 'popular'], true),
  ('Paneer Butter Masala', 'Creamy paneer curry', 260.00, 'Mains', ARRAY['vegetarian', 'comfort'], true),
  ('Dal Tadka', 'Tempered lentil curry', 200.00, 'Mains', ARRAY['vegetarian', 'comfort'], true),
  ('Butter Naan', 'Soft butter naan', 50.00, 'Mains', ARRAY['bread'], true),
  ('Jeera Rice', 'Cumin flavored rice', 180.00, 'Mains', ARRAY['rice'], true),
  ('Veg Fried Rice', 'Stir-fried rice with veggies', 190.00, 'Mains', ARRAY['vegetarian', 'rice'], true),
  ('Chicken Curry', 'Spiced chicken curry', 270.00, 'Mains', ARRAY['hot', 'spicy'], true),
  ('Veg Meals', 'Rice, curry and sides', 200.00, 'Mains', ARRAY['vegetarian'], true),

  -- Pasta
  ('White Sauce Pasta', 'Creamy white sauce pasta', 240.00, 'Pasta', ARRAY['comfort'], true),
  ('Red Sauce Pasta', 'Tomato basil pasta', 220.00, 'Pasta', ARRAY['hot'], true),
  ('Pink Sauce Pasta', 'Blend of red and white sauce', 250.00, 'Pasta', ARRAY['popular'], true),
  ('Alfredo Pasta', 'Classic alfredo pasta', 260.00, 'Pasta', ARRAY['comfort'], true),
  ('Arrabbiata Pasta', 'Spicy tomato pasta', 230.00, 'Pasta', ARRAY['spicy', 'hot'], true),
  ('Mac & Cheese', 'Cheesy macaroni', 240.00, 'Pasta', ARRAY['comfort'], true),
  ('Chicken Alfredo Pasta', 'Creamy pasta with chicken', 290.00, 'Pasta', ARRAY['comfort'], true),

  -- Grills
  ('Grilled Chicken', 'Herb grilled chicken', 320.00, 'Grills', ARRAY['hot'], true),
  ('Chicken BBQ Wings', 'Smoky BBQ wings', 300.00, 'Grills', ARRAY['spicy'], true),
  ('Tandoori Chicken (Half)', 'Smoky tandoori chicken', 340.00, 'Grills', ARRAY['signature', 'hot'], true),
  ('Grilled Fish', 'Grilled fish fillet', 360.00, 'Grills', ARRAY['seafood', 'hot'], true),
  ('Paneer Grill', 'Grilled paneer platter', 280.00, 'Grills', ARRAY['vegetarian', 'hot'], true),
  ('Seekh Kebab', 'Spiced minced kebabs', 300.00, 'Grills', ARRAY['hot'], true),
  ('Mixed Grill Platter', 'Assorted grills platter', 520.00, 'Grills', ARRAY['signature'], true),

  -- Seafood
  ('Fish Fry', 'Crispy fried fish', 320.00, 'Seafood', ARRAY['seafood', 'hot'], true),
  ('Prawn Fry', 'Spicy prawn fry', 380.00, 'Seafood', ARRAY['seafood', 'spicy'], true),
  ('Prawn Curry', 'Prawns in spiced curry', 360.00, 'Seafood', ARRAY['seafood', 'hot'], true),
  ('Fish Curry', 'Classic fish curry', 300.00, 'Seafood', ARRAY['seafood', 'hot'], true),
  ('Grilled Prawns', 'Grilled prawns with herbs', 420.00, 'Seafood', ARRAY['seafood', 'signature'], true),
  ('Pepper Fish', 'Pepper spiced fish', 340.00, 'Seafood', ARRAY['seafood', 'spicy'], true),

  -- Salads
  ('Green Salad', 'Fresh greens and veggies', 140.00, 'Salads', ARRAY['healthy', 'light'], true),
  ('Caesar Salad', 'Classic caesar salad', 220.00, 'Salads', ARRAY['cold', 'healthy'], true),
  ('Greek Salad', 'Feta, olives, and veggies', 240.00, 'Salads', ARRAY['cold', 'healthy'], true),
  ('Fruit Salad', 'Seasonal fruit bowl', 160.00, 'Salads', ARRAY['cold', 'light'], true),
  ('Veggie Salad', 'Mixed vegetable salad', 180.00, 'Salads', ARRAY['healthy', 'light'], true),
  ('Chicken Salad', 'Protein-rich chicken salad', 260.00, 'Salads', ARRAY['healthy'], true),
  ('Sprouts Salad', 'Fresh sprouts salad', 150.00, 'Salads', ARRAY['healthy', 'light'], true),

  -- Desserts
  ('Gulab Jamun', 'Milk dumplings in syrup', 90.00, 'Desserts', ARRAY['dessert', 'signature'], true),
  ('Ice Cream Scoop', 'Single scoop ice cream', 100.00, 'Desserts', ARRAY['dessert', 'cold'], true),
  ('Brownie with Ice Cream', 'Warm brownie with ice cream', 180.00, 'Desserts', ARRAY['dessert', 'comfort'], true),
  ('Chocolate Cake', 'Rich chocolate cake slice', 160.00, 'Desserts', ARRAY['dessert'], true),
  ('Fruit Custard', 'Creamy fruit custard', 120.00, 'Desserts', ARRAY['dessert'], true),
  ('Rasmalai', 'Creamy saffron rasmalai', 130.00, 'Desserts', ARRAY['dessert'], true),

  -- Beverages
  ('Tea', 'Classic hot tea', 40.00, 'Beverages', ARRAY['hot', 'beverage'], true),
  ('Coffee', 'Classic hot coffee', 60.00, 'Beverages', ARRAY['hot', 'beverage'], true),
  ('Cold Coffee', 'Chilled coffee', 120.00, 'Beverages', ARRAY['cold', 'beverage'], true),
  ('Lemon Juice', 'Fresh lemon juice', 70.00, 'Beverages', ARRAY['cold', 'refreshing'], true),
  ('Buttermilk', 'Spiced buttermilk', 60.00, 'Beverages', ARRAY['cold', 'refreshing'], true),
  ('Fresh Fruit Juice', 'Seasonal fruit juice', 110.00, 'Beverages', ARRAY['cold', 'refreshing'], true),
  ('Soft Drinks', 'Chilled soft drink', 60.00, 'Beverages', ARRAY['cold', 'beverage'], true),
  ('Milkshake', 'Thick milkshake', 150.00, 'Beverages', ARRAY['cold', 'dessert'], true),
  ('Coconut Water', 'Fresh coconut water', 80.00, 'Beverages', ARRAY['cold', 'refreshing'], true);
