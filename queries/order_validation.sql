-- Capstone Module 2 — Validate the order created by your Playwright script.
-- Replace the TODO below with a single SELECT that joins orders to users and
-- returns the newest order for capstone.guest@example.test.

-- TODO: Write your SELECT query here (one statement only).

SELECT o.*, u.email from orders AS o join users As u on o.user_id= u.id 
Where u.email='capstone.guest@example.test' Order By created_at desc
Limit 1