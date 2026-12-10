
import { useState, useEffect } from 'react';
import './App.css';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';

const API_URL = 'http://localhost:8080/api/products';
const TRANSACTION_API_URL = 'http://localhost:8080/api/transactions';

function App() {
  const [products, setProducts] = useState([]);
  const [transactions, setTransactions] = useState([]);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [stock, setStock] = useState('');

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [sortOption, setSortOption] = useState('name-asc');

  const [editingId, setEditingId] = useState(null);
  const [restockingId, setRestockingId] = useState(null);
  const [restockQuantity, setRestockQuantity] = useState('');
  const [reducingId, setReducingId] = useState(null);
  const [reduceQuantity, setReduceQuantity] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [transactionLoading, setTransactionLoading] = useState(true);
  const [transactionError, setTransactionError] = useState('');
  const [activeSection, setActiveSection] = useState('dashboard');

  useEffect(() => {
    fetchProducts();
    fetchTransactions();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await fetch(API_URL);
      if (!response.ok) throw new Error('Unable to fetch products.');
      setProducts(await response.json());
    } catch (err) {
      setError(err.message || 'Unable to fetch products.');
    } finally {
      setLoading(false);
    }
  };

  const fetchTransactions = async () => {
    try {
      setTransactionLoading(true);
      setTransactionError('');
      const response = await fetch(TRANSACTION_API_URL);
      if (!response.ok) throw new Error('Unable to fetch transaction history.');
      setTransactions(await response.json());
    } catch (err) {
      setTransactionError(err.message || 'Unable to load transaction history.');
    } finally {
      setTransactionLoading(false);
    }
  };

  const navigateTo = (section) => {
    setActiveSection(section);
    document.getElementById(section)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  };

  const formatDate = (dateValue) => {
    if (!dateValue) return '-';
    const date = new Date(dateValue);
    return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString();
  };

  const getStatus = (quantity) => {
    if (quantity === 0) return 'Out of Stock';
    if (quantity <= 10) return 'Low Stock';
    return 'Available';
  };

  const getStatusClass = (quantity) =>
    getStatus(quantity).toLowerCase().replaceAll(' ', '-');

  const resetForm = () => {
    setName('');
    setCategory('');
    setStock('');
    setEditingId(null);
  };

  const saveProduct = async (e) => {
    e.preventDefault();

    if (!name.trim() || !category.trim() || stock === '') {
      alert('Please fill in all fields.');
      return;
    }

    const quantity = Number(stock);

    if (!Number.isInteger(quantity) || quantity < 0) {
      alert('Stock must be a whole number greater than or equal to zero.');
      return;
    }

    const product = {
      name: name.trim(),
      category: category.trim(),
      quantity
    };

    try {
      const response = await fetch(
        editingId ? `${API_URL}/${editingId}` : API_URL,
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(product)
        }
      );

      if (!response.ok) throw new Error('Unable to save product.');

      await fetchProducts();
      alert(editingId ? 'Product updated successfully!' : 'Product added successfully!');
      resetForm();
    } catch (err) {
      alert(err.message || 'Something went wrong.');
    }
  };

  const editProduct = (product) => {
    setName(product.name);
    setCategory(product.category);
    setStock(String(product.quantity));
    setEditingId(product.id);
    setRestockingId(null);
    setReducingId(null);
    navigateTo('inventory');
  };

  const deleteProduct = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;

    try {
      const response = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Unable to delete product.');

      setProducts((previous) => previous.filter((product) => product.id !== id));

      if (editingId === id) resetForm();
      if (restockingId === id) cancelRestock();
      if (reducingId === id) cancelReduce();

      await fetchTransactions();
      alert('Product deleted successfully!');
    } catch (err) {
      alert(err.message || 'Unable to delete product.');
    }
  };

  const openRestockForm = (product) => {
    setRestockingId(product.id);
    setRestockQuantity('');
    setReducingId(null);
    setEditingId(null);
  };

  const cancelRestock = () => {
    setRestockingId(null);
    setRestockQuantity('');
  };

  const restockProduct = async (e, product) => {
    e.preventDefault();
    if (!product) return;

    const quantityToAdd = Number(restockQuantity);

    if (!Number.isInteger(quantityToAdd) || quantityToAdd <= 0) {
      alert('Please enter a valid positive whole number.');
      return;
    }

    const updatedProduct = {
      name: product.name,
      category: product.category,
      quantity: product.quantity + quantityToAdd,
      additionalStock: quantityToAdd
    };

    try {
      const response = await fetch(`${API_URL}/${product.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedProduct)
      });

      if (!response.ok) throw new Error('Unable to restock product.');

      await fetchProducts();
      await fetchTransactions();
      cancelRestock();
      alert('Stock added successfully!');
    } catch (err) {
      alert(err.message || 'Unable to restock product.');
    }
  };

  const openReduceForm = (product) => {
    setReducingId(product.id);
    setReduceQuantity('');
    setRestockingId(null);
    setEditingId(null);
  };

  const cancelReduce = () => {
    setReducingId(null);
    setReduceQuantity('');
  };

  const reduceProductStock = async (e, product) => {
    e.preventDefault();
    if (!product) return;

    const quantityToReduce = Number(reduceQuantity);

    if (!Number.isInteger(quantityToReduce) || quantityToReduce <= 0) {
      alert('Please enter a valid positive whole number.');
      return;
    }

    if (quantityToReduce > product.quantity) {
      alert('You cannot reduce more stock than available.');
      return;
    }

    const updatedProduct = {
      name: product.name,
      category: product.category,
      quantity: product.quantity - quantityToReduce
    };

    try {
      const response = await fetch(`${API_URL}/${product.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedProduct)
      });

      if (!response.ok) throw new Error('Unable to reduce stock.');

      await fetchProducts();
      await fetchTransactions();
      cancelReduce();
      alert('Stock reduced successfully!');
    } catch (err) {
      alert(err.message || 'Unable to reduce stock.');
    }
  };

  // Search, filter and sort
  const searchedProducts = products.filter((product) => {
    const value = search.toLowerCase();
    return (
      product.name.toLowerCase().includes(value) ||
      product.category.toLowerCase().includes(value)
    );
  });

  const filteredProducts = searchedProducts.filter((product) =>
    filter === 'All' ? true : getStatus(product.quantity) === filter
  );

  const displayedProducts = [...filteredProducts].sort((a, b) => {
    switch (sortOption) {
      case 'name-asc': return a.name.localeCompare(b.name);
      case 'name-desc': return b.name.localeCompare(a.name);
      case 'quantity-asc': return a.quantity - b.quantity;
      case 'quantity-desc': return b.quantity - a.quantity;
      default: return 0;
    }
  });

  // Dashboard statistics
  const totalProducts = products.length;
  const availableProducts = products.filter((p) => p.quantity > 10).length;
  const lowStockProducts = products.filter(
    (p) => p.quantity > 0 && p.quantity <= 10
  ).length;
  const outOfStockProducts = products.filter((p) => p.quantity === 0).length;
  const totalStockQuantity = products.reduce((total, p) => total + p.quantity, 0);

  const categorySummary = Object.values(
    products.reduce((summary, product) => {
      const categoryName = product.category.trim();

      if (!summary[categoryName]) {
        summary[categoryName] = {
          category: categoryName,
          productCount: 0,
          totalStock: 0
        };
      }

      summary[categoryName].productCount += 1;
      summary[categoryName].totalStock += product.quantity;
      return summary;
    }, {})
  ).sort((a, b) => a.category.localeCompare(b.category));

  const categoryChartData = categorySummary.map((item) => ({
    category: item.category,
    stock: item.totalStock
  }));

  const productChartData = products.map((product) => ({
    name: product.name,
    stock: product.quantity
  }));

  const statusChartData = [
    { name: 'Available', value: availableProducts, color: '#16a34a' },
    { name: 'Low Stock', value: lowStockProducts, color: '#f59e0b' },
    { name: 'Out of Stock', value: outOfStockProducts, color: '#dc2626' }
  ];

  // Excel export: inventory
  const exportInventory = () => {
    if (!products.length) {
      alert('No inventory data available to export.');
      return;
    }

    const data = products.map((p) => ({
      'Product ID': p.id,
      'Product Name': p.name,
      Category: p.category,
      'Stock Quantity': p.quantity,
      'Stock Status': getStatus(p.quantity)
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Inventory');
    XLSX.writeFile(workbook, 'Inventory_Report.xlsx');
  };

  // Excel export: transactions
  const exportTransactions = () => {
    if (!transactions.length) {
      alert('No transaction data available to export.');
      return;
    }

    const data = transactions.map((t) => ({
      'Transaction ID': t.id,
      'Product ID': t.productId,
      'Product Name': t.productName,
      'Transaction Type': t.transactionType,
      'Quantity Changed': t.quantityChanged,
      'Previous Stock': t.previousQuantity,
      'New Stock': t.newQuantity,
      'Date & Time': formatDate(t.transactionDate)
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Transactions');
    XLSX.writeFile(workbook, 'Inventory_Transaction_Report.xlsx');
  };

  // PDF export
  const exportPDFReport = () => {
    if (!products.length) {
      alert('No inventory data available to generate a PDF report.');
      return;
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('Smart Inventory Management', pageWidth / 2, 18, {
      align: 'center'
    });

    doc.setFontSize(15);
    doc.text('Inventory Report', pageWidth / 2, 28, { align: 'center' });

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 38);

    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('1. Inventory Overview', 14, 50);

    autoTable(doc, {
      startY: 55,
      head: [['Metric', 'Value']],
      body: [
        ['Total Products', totalProducts],
        ['Available Products', availableProducts],
        ['Low Stock Products', lowStockProducts],
        ['Out of Stock Products', outOfStockProducts],
        ['Total Stock Quantity', totalStockQuantity]
      ],
      theme: 'grid',
      headStyles: { fillColor: [37, 99, 235] },
      styles: { fontSize: 10 }
    });

    let nextY = doc.lastAutoTable.finalY + 15;

    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('2. Category-wise Inventory Summary', 14, nextY);

    autoTable(doc, {
      startY: nextY + 5,
      head: [['Category', 'Product Count', 'Total Stock']],
      body: categorySummary.map((item) => [
        item.category, item.productCount, item.totalStock
      ]),
      theme: 'grid',
      headStyles: { fillColor: [37, 99, 235] },
      styles: { fontSize: 9 }
    });

    nextY = doc.lastAutoTable.finalY + 15;

    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('3. Product Inventory Details', 14, nextY);

    autoTable(doc, {
      startY: nextY + 5,
      head: [['ID', 'Product Name', 'Category', 'Quantity', 'Status']],
      body: products.map((p) => [
        p.id, p.name, p.category, p.quantity, getStatus(p.quantity)
      ]),
      theme: 'grid',
      headStyles: { fillColor: [37, 99, 235] },
      styles: { fontSize: 8, cellPadding: 3 },
      columnStyles: {
        0: { cellWidth: 12 },
        1: { cellWidth: 45 },
        2: { cellWidth: 40 },
        3: { cellWidth: 25 },
        4: { cellWidth: 35 }
      }
    });

    const pageCount = doc.internal.getNumberOfPages();

    for (let page = 1; page <= pageCount; page++) {
      doc.setPage(page);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(
        `Page ${page} of ${pageCount}`,
        pageWidth - 14,
        doc.internal.pageSize.getHeight() - 10,
        { align: 'right' }
      );
    }

    doc.save('Inventory_Report.pdf');
  };

  return (
    <div className="app-shell">

      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon">📦</div>
          <div>
            <h2>Smart Inventory</h2>
            <span>Management System</span>
          </div>
        </div>

        <p className="sidebar-label">MAIN MENU</p>

        <nav className="sidebar-nav">
          <button
            className={activeSection === 'dashboard' ? 'nav-link active' : 'nav-link'}
            onClick={() => navigateTo('dashboard')}
          >
            <span>▦</span> Dashboard
          </button>

          <button
            className={activeSection === 'inventory' ? 'nav-link active' : 'nav-link'}
            onClick={() => navigateTo('inventory')}
          >
            <span>📋</span> Inventory
          </button>

          <button
            className={activeSection === 'analytics' ? 'nav-link active' : 'nav-link'}
            onClick={() => navigateTo('analytics')}
          >
            <span>📊</span> Analytics
          </button>

          <button
            className={activeSection === 'transactions' ? 'nav-link active' : 'nav-link'}
            onClick={() => navigateTo('transactions')}
          >
            <span>🔄</span> Transactions
          </button>
        </nav>

        <div className="sidebar-footer">
          <span>●</span> Inventory System
          <small>Version 1.0</small>
        </div>
      </aside>

      {/* Main Dashboard */}
      <main className="main-content">

        <header className="topbar">
          <div>
            <h1>Smart Inventory Management</h1>
            <p>Manage your products and stock efficiently.</p>
          </div>
          <div className="topbar-status">
            <span className="online-dot"></span> System Active
          </div>
        </header>

        {/* Dashboard */}
        <section id="dashboard" className="content-section">
          <div className="section-heading">
            <div>
              <h2>Dashboard Overview</h2>
              <p>Here is a summary of your inventory.</p>
            </div>
          </div>

          <div className="dashboard">
            <div className="card">
              <h3>Total Products</h3>
              <h2>{totalProducts}</h2>
              <p>Products in inventory</p>
            </div>

            <div className="card">
              <h3>Available Products</h3>
              <h2>{availableProducts}</h2>
              <p>Products with sufficient stock</p>
            </div>

            <div className="card">
              <h3>Low Stock</h3>
              <h2>{lowStockProducts}</h2>
              <p>Products need restocking</p>
            </div>

            <div className="card">
              <h3>Out of Stock</h3>
              <h2>{outOfStockProducts}</h2>
              <p>Products unavailable</p>
            </div>

            <div className="card">
              <h3>Total Stock Quantity</h3>
              <h2>{totalStockQuantity}</h2>
              <p>Total units in inventory</p>
            </div>
          </div>

          <h2 className="subsection-title">Inventory Alerts</h2>

          <div className="alerts-container">
            {products.filter((p) => p.quantity === 0).map((p) => (
              <div className="alert-danger" key={p.id}>
                <strong>{p.name}</strong> is unavailable. Please restock immediately.
              </div>
            ))}

            {products.filter((p) => p.quantity > 0 && p.quantity <= 10).map((p) => (
              <div className="alert-warning" key={p.id}>
                <strong>{p.name}</strong> has only {p.quantity} units remaining.
              </div>
            ))}

            {lowStockProducts === 0 && outOfStockProducts === 0 && (
              <div className="alert-success">
                All products have sufficient stock.
              </div>
            )}
          </div>

          <h2 className="subsection-title">Category-wise Inventory Summary</h2>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Number of Products</th>
                  <th>Total Stock</th>
                </tr>
              </thead>
              <tbody>
                {categorySummary.length ? categorySummary.map((item) => (
                  <tr key={item.category}>
                    <td>{item.category}</td>
                    <td>{item.productCount}</td>
                    <td>{item.totalStock}</td>
                  </tr>
                )) : (
                  <tr><td colSpan="3">No category data available.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Analytics */}
        <section id="analytics" className="content-section">
          <div className="section-heading">
            <div>
              <h2>Dashboard Analytics</h2>
              <p>Visual insights into your inventory.</p>
            </div>
          </div>

          <div className="analytics-grid">
            <div className="analytics-card">
              <h3>Category-wise Stock Distribution</h3>
              {categoryChartData.length ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={categoryChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="category" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="stock" fill="#2563eb" />
                  </BarChart>
                </ResponsiveContainer>
              ) : <p>No category data available.</p>}
            </div>

            <div className="analytics-card">
              <h3>Product-wise Stock Comparison</h3>
              {productChartData.length ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={productChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="stock" fill="#16a34a" />
                  </BarChart>
                </ResponsiveContainer>
              ) : <p>No product data available.</p>}
            </div>

            <div className="analytics-card">
              <h3>Inventory Status Distribution</h3>
              {totalProducts > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={statusChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={85}
                      label
                    >
                      {statusChartData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : <p>No inventory data available.</p>}
            </div>
          </div>
        </section>

        {/* Inventory */}
        <section id="inventory" className="content-section">
          <div className="section-heading">
            <div>
              <h2>Product Inventory</h2>
              <p>Add, update, search and manage your products.</p>
            </div>
          </div>

          <h3 className="subsection-title">
            {editingId ? 'Update Product' : 'Add New Product'}
          </h3>

          <form className="product-form" onSubmit={saveProduct}>
            <input
              type="text"
              placeholder="Product Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <input
              type="text"
              placeholder="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            />

            <input
              type="number"
              placeholder="Stock Quantity"
              min="0"
              step="1"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              required
            />

            <button type="submit">
              {editingId ? 'Update Product' : 'Add Product'}
            </button>

            {editingId && (
              <button type="button" onClick={resetForm}>Cancel</button>
            )}
          </form>

          <div className="inventory-actions">
            <button onClick={exportInventory}>Export to Excel</button>
            <button onClick={exportPDFReport}>Download PDF Report</button>
          </div>

          <div className="filter-section">
            <input
              className="search-box"
              type="text"
              placeholder="Search by product name or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="All">All Products</option>
              <option value="Available">Available</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>

            <select value={sortOption} onChange={(e) => setSortOption(e.target.value)}>
              <option value="name-asc">Name (A-Z)</option>
              <option value="name-desc">Name (Z-A)</option>
              <option value="quantity-asc">Stock (Low to High)</option>
              <option value="quantity-desc">Stock (High to Low)</option>
            </select>
          </div>

          {loading && <p>Loading products...</p>}
          {error && <p className="error-message">{error}</p>}

          {!loading && !error && (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Product Name</th>
                    <th>Category</th>
                    <th>Stock</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedProducts.length ? displayedProducts.map((product) => (
                    <tr key={product.id}>
                      <td>{product.id}</td>
                      <td>{product.name}</td>
                      <td>{product.category}</td>
                      <td>
                        <span className={`stock-quantity ${getStatusClass(product.quantity)}`}>
                          {product.quantity}
                        </span>
                      </td>
                      <td>
                        <span className={`status ${getStatusClass(product.quantity)}`}>
                          {getStatus(product.quantity)}
                        </span>
                      </td>
                      <td className="action-buttons">
                        <button onClick={() => editProduct(product)}>Edit</button>
                        <button onClick={() => openRestockForm(product)}>Restock</button>
                        <button onClick={() => openReduceForm(product)}>Reduce Stock</button>
                        <button className="delete-btn" onClick={() => deleteProduct(product.id)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan="6">No products found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {restockingId !== null && (
            <div className="product-form">
              <h3>Restock Product</h3>
              <form onSubmit={(e) => restockProduct(
                e, products.find((p) => p.id === restockingId)
              )}>
                <input
                  type="number"
                  placeholder="Enter quantity to add"
                  min="1"
                  step="1"
                  value={restockQuantity}
                  onChange={(e) => setRestockQuantity(e.target.value)}
                  required
                />
                <button type="submit">Add Stock</button>
                <button type="button" onClick={cancelRestock}>Cancel</button>
              </form>
            </div>
          )}

          {reducingId !== null && (
            <div className="product-form">
              <h3>Reduce Product Stock</h3>
              <form onSubmit={(e) => reduceProductStock(
                e, products.find((p) => p.id === reducingId)
              )}>
                <input
                  type="number"
                  placeholder="Enter quantity to reduce"
                  min="1"
                  step="1"
                  value={reduceQuantity}
                  onChange={(e) => setReduceQuantity(e.target.value)}
                  required
                />
                <button type="submit">Reduce Stock</button>
                <button type="button" onClick={cancelReduce}>Cancel</button>
              </form>
            </div>
          )}
        </section>

        {/* Transactions */}
        <section id="transactions" className="content-section">
          <div className="section-heading">
            <div>
              <h2>Inventory Transaction History</h2>
              <p>Track all stock additions and reductions.</p>
            </div>
          </div>

          <div className="inventory-actions">
            <button onClick={exportTransactions}>
              Export Transaction History to Excel
            </button>
          </div>

          {transactionLoading && <p>Loading transaction history...</p>}
          {transactionError && <p className="error-message">{transactionError}</p>}

          {!transactionLoading && !transactionError && (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Transaction ID</th>
                    <th>Product ID</th>
                    <th>Product Name</th>
                    <th>Type</th>
                    <th>Quantity Changed</th>
                    <th>Previous Stock</th>
                    <th>New Stock</th>
                    <th>Date & Time</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.length ? transactions.map((t) => (
                    <tr key={t.id}>
                      <td>{t.id}</td>
                      <td>{t.productId}</td>
                      <td>{t.productName}</td>
                      <td>{t.transactionType}</td>
                      <td>{t.quantityChanged}</td>
                      <td>{t.previousQuantity}</td>
                      <td>{t.newQuantity}</td>
                      <td>{formatDate(t.transactionDate)}</td>
                    </tr>
                  )) : (
                    <tr><td colSpan="8">No transaction history available.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="dashboard-footer">
          Smart Inventory Management System | Built with React, Spring Boot and MySQL
        </footer>

      </main>
    </div>
  );
}

export default App;
