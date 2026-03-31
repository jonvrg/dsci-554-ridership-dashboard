# TransitVis Demo

This folder contains the technical skeleton demo for **TransitVis**, an interactive visualization system for comparing public transportation across major cities.

## Overview

The demo is built with **React + Bootstrap** and includes:

- A homepage comparing **New York City**, **Los Angeles**, and **London**
- Placeholder maps and KPI cards for each city
- A detailed **Los Angeles deep dive page**
- Cross-city highlights and quick insights
- Routing between pages using React Router

This is an early demonstration of the layout and interaction structure.

## Demo Pages

- **Home Page**
  - Intro panel, Three city comparison cards, KPI overview for each city, Cross-city highlights, Quick insights

- **Detail Pages**
  - Los Angeles
  - New York City (Extra Time)
  - London (Extra Time)

Each detail page contains:
- A larger city map
- Toggle / legend placeholders
- Additional placeholder layers
- Navigation back to the homepage

## Screenshots

### Home Page
![Home](./public/home-demo.png)

### Comparison Section
![Comparison](./public/comparison-demo.png)

### Los Angeles Detail
![LA](./public/la-detail-demo.png)

## How to Run

1. Go to the demo folder:
    cd demo

2. Install dependencies:
    npm install

3. Start the development server:
    npm run dev

4. Open the local URL shown in the terminal (usually http://localhost:5173)

## Technologies Used (Skeleton Demo)
- React, React Router
- Bootstrap
- Vite