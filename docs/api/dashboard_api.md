# Dashboard API Documentation

This document describes the API endpoints required to power the Admin Dashboard Overview page.

---

## 1. Overview Statistics

Fetch summarized metrics for the dashboard header.

- **URL**: `/api/dashboard/stats`
- **Method**: `GET`
- **Description**: Returns key performance indicators with comparison data from the previous period.
- **Query Parameters**:
  - `period`: `string` (default: `month`) - Options: `day`, `week`, `month`, `year`
- **Success Response**:
  - **Code**: 200 OK
  - **Content**:
    ```json
    {
      "stats": [
        {
          "title": "Total Revenue",
          "value": 124500.0,
          "trend": "up",
          "trendValue": "12.5%",
          "trendLabel": "vs last month",
          "suffix": "$"
        },
        {
          "title": "Total Orders",
          "value": 1240,
          "trend": "up",
          "trendValue": "8%",
          "trendLabel": "vs last month",
          "suffix": ""
        },
        {
          "title": "Active Customers",
          "value": 850,
          "trend": "up",
          "trendValue": "15.2%",
          "trendLabel": "vs last month",
          "suffix": ""
        },
        {
          "title": "Active Products",
          "value": 573,
          "trend": "down",
          "trendValue": "2.1%",
          "trendLabel": "vs last month",
          "suffix": ""
        }
      ]
    }
    ```

---

## 2. Store Performance Chart

Fetch time-series data for historical analytics across multiple metrics.

- **URL**: `/api/dashboard/chart`
- **Method**: `GET`
- **Description**: Returns a breakdown of revenue, orders, customers, and products for a specific range and precision.
- **Query Parameters**:
  - `from`: `ISO Date` (e.g., `2024-04-01`)
  - `to`: `ISO Date` (e.g., `2024-06-30`)
  - `precision`: `string` (default: `day`) - Options:
    - `hour`: Returns 24 data points for a single day (returns `HH:00` format).
    - `day`: Returns daily data points for the range.
    - `month`: Returns monthly totals for the range (e.g., for "Year view").
- **Success Response**:
  - **Code**: 200 OK
  - **Content**:
    ```json
    {
      "data": [
        {
          "date": "2024-04-01",
          "revenue": 2220,
          "orders": 15,
          "customers": 820,
          "products": 560
        },
        {
          "date": "2024-04-02",
          "revenue": 970,
          "orders": 18,
          "customers": 822,
          "products": 560
        }
      ],
      "summary": {
        "totalRevenue": 250000,
        "totalOrders": 1200,
        "latestCustomerCount": 920,
        "latestProductCount": 610
      }
    }
    ```

---

## 3. Low Stock Alerts

Identify products requiring inventory restock. Shown next to the chart in the Overview.

- **URL**: `/api/dashboard/low-stock`
- **Method**: `GET`
- **Description**: Returns a list of products where stock levels are below the defined threshold.
- **Query Parameters**:
  - `limit`: `number` (default: 5)
- **Success Response**:
  - **Code**: 200 OK
  - **Content**:
    ```json
    {
      "products": [
        {
          "name": "Leather Handbag",
          "sku": "BG-001",
          "stock": 2,
          "status": "CRITICAL"
        }
      ]
    }
    ```

---

## 4. Recent Orders

Detailed view of the latest transactions. Shown in the main operational grid.

- **URL**: `/api/dashboard/recent-orders`
- **Method**: `GET`
- **Query Parameters**:
  - `limit`: `number` (default: 10)
- **Success Response**:
  - **Code**: 200 OK
  - **Content**:
    ```json
    {
      "orders": [
        {
          "id": "ORD001",
          "customer": "John Doe",
          "email": "john@example.com",
          "amount": 250.0,
          "status": "DELIVERED",
          "date": "2024-03-20"
        }
      ]
    }
    ```

---

## 5. Top Selling Products

Ranking of products by sales performance. Shown in the operational row between Recent Orders and Activity Log.

- **URL**: `/api/dashboard/top-products`
- **Method**: `GET`
- **Description**: Lists products ordered by revenue or sales volume.
- **Query Parameters**:
  - `sortBy`: `string` (default: `revenue`) - Options: `revenue`, `sales`
  - `limit`: `number` (default: 5)
- **Success Response**:
  - **Code**: 200 OK
  - **Content**:
    ```json
    {
      "products": [
        {
          "name": "Luxury Leather Bag",
          "category": "Accessories",
          "revenue": 4500,
          "sales": 120,
          "image": "👜"
        }
      ]
    }
    ```

---

## 6. Admin Activity Log

Audit trail of dashboard actions. Shown in the operational row.

- **URL**: `/api/dashboard/activity-log`
- **Method**: `GET`
- **Query Parameters**:
  - `limit`: `number` (default: 10)
- **Success Response**:
  - **Code**: 200 OK
  - **Content**:
    ```json
    {
      "activities": [
        {
          "admin": "Alex Chen",
          "action": "Updated price for \"Leather Handbag\"",
          "time": "12 mins ago",
          "type": "UPDATE"
        }
      ]
    }
    ```

---

## 7. Optional / Future APIs

Endpoints that are available in the system but may not be shown on every device or layout.
