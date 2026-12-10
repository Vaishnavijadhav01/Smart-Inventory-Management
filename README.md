# Smart Inventory Management System

A full-stack web application designed to manage inventory efficiently. It helps users track products, monitor stock levels, manage inventory transactions, and analyze inventory data through an interactive dashboard.

## 🚀 Features

- **Dashboard:** View total products, available stock, low-stock items, and out-of-stock products.
- **Product Management:** Add, update, delete, and view products.
- **Search and Filtering:** Search products and filter inventory based on stock status and category.
- **Sorting:** Sort product records for easier management.
- **Stock Management:** Increase or decrease product quantities.
- **Transaction History:** Track inventory stock movements and transaction records.
- **Low Stock Alerts:** Identify products that need restocking.
- **Analytics Dashboard:** Visualize inventory data using interactive charts.
- **Excel Export:** Export inventory data to Excel.
- **PDF Export:** Generate PDF reports of inventory data.

## 🛠️ Technologies Used

### Frontend
- React.js
- JavaScript
- HTML5
- CSS3
- Recharts
- SheetJS (xlsx)
- jsPDF

### Backend
- Java
- Spring Boot
- Spring Data JPA
- Hibernate
- Maven

### Database
- MySQL

### Tools
- Visual Studio Code
- IntelliJ IDEA
- Git and GitHub
- Postman

## 📁 Project Structure

```text
Smart-Inventory-Management/
│
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/
│   │   │   └── resources/
│   │   │       └── application.properties
│   │   └── test/
│   ├── pom.xml
│   └── mvnw
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

## ⚙️ Installation and Setup

### Prerequisites

Make sure you have installed:

- Java 21
- Node.js and npm
- MySQL 8.0+
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Vaishnavijadhav01/Smart-Inventory-Management.git
```

```bash
cd Smart-Inventory-Management
```

### 2. Configure the MySQL Database

Open MySQL and execute:

```sql
CREATE DATABASE inventory_db;
```

Update the database configuration in:

`backend/src/main/resources/application.properties`

Configure your MySQL username and password using environment variables.

### 3. Run the Backend

Open a terminal:

```bash
cd backend
```

For Windows PowerShell, set your MySQL password:

```powershell
$env:DB_PASSWORD="your
