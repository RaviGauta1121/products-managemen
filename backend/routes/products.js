const express = require("express");
const router = express.Router();
const db = require("../db"); // MySQL connection

// Fetch Live Products (public endpoint) - MUST come before /:id route
router.get("/live", (req, res) => {
  const query = `
    SELECT product_id, product_name, product_desc
    FROM Products 
    WHERE status='Published' AND is_deleted=FALSE
    ORDER BY created_at DESC
  `;
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Get All Products (for admin - includes all statuses)
router.get("/", (req, res) => {
  const query = `
    SELECT product_id, product_name, product_desc, status, created_by, updated_by,
           created_at, updated_at
    FROM Products 
    WHERE is_deleted=FALSE
    ORDER BY created_at DESC
  `;
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Get Single Product (needed for edit form) - MUST come after specific routes
router.get("/:id", (req, res) => {
  const productId = parseInt(req.params.id);
  
  // Validate that ID is a number
  if (isNaN(productId)) {
    return res.status(400).json({ error: "Invalid product ID" });
  }
  
  const query = `
    SELECT product_id, product_name, product_desc, status, created_by, updated_by
    FROM Products 
    WHERE product_id=? AND is_deleted=FALSE
  `;
  
  db.query(query, [productId], (err, results) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ error: err.message });
    }
    
    if (results.length === 0) {
      return res.status(404).json({ error: "Product not found" });
    }
    
    res.json(results[0]);
  });
});

// Add New Product
router.post("/", (req, res) => {
  const { product_name, product_desc, created_by, status } = req.body;
  
  // Basic validation
  if (!product_name || product_name.trim() === "") {
    return res.status(400).json({ error: "Product name is required" });
  }
  
  const query = `
    INSERT INTO Products (product_name, product_desc, created_by, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, NOW(), NOW())
  `;
  
  db.query(query, [
    product_name.trim(), 
    product_desc || "", 
    created_by || "system", 
    status || "Draft"
  ], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ 
      message: "Product created successfully", 
      product_id: result.insertId 
    });
  });
});

// Edit Product
router.put("/:id", (req, res) => {
  const { product_name, product_desc, status, updated_by } = req.body;
  
  // Basic validation
  if (!product_name || product_name.trim() === "") {
    return res.status(400).json({ error: "Product name is required" });
  }
  
  const query = `
    UPDATE Products 
    SET product_name=?, product_desc=?, status=?, updated_by=?, updated_at=NOW()
    WHERE product_id=? AND is_deleted=FALSE
  `;
  
  db.query(query, [
    product_name.trim(), 
    product_desc || "", 
    status || "Draft", 
    updated_by || "system", 
    req.params.id
  ], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Product not found or already deleted" });
    }
    
    res.json({ message: "Product updated successfully" });
  });
});

// Soft Delete Product
router.delete("/:id", (req, res) => {
  const { updated_by } = req.body;
  const query = `
    UPDATE Products 
    SET is_deleted=TRUE, updated_by=?, updated_at=NOW()
    WHERE product_id=? AND is_deleted=FALSE
  `;
  
  db.query(query, [updated_by || "system", req.params.id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Product not found or already deleted" });
    }
    
    res.json({ message: "Product deleted successfully" });
  });
});

module.exports = router;