# 🚀 Quick Start Guide - CodeCanvas Advanced Features

## 🎯 New Features Overview

CodeCanvas now supports **7 major features** that make it the most comprehensive AI code generation platform:

1. **Text-Only Generation** - No image required!
2. **Multi-Image Upload** - Generate complete multi-screen apps
3. **Component Library Selection** - Chakra UI, Material-UI, shadcn/ui
4. **CSS Framework Options** - Bootstrap, Styled Components, CSS Modules, Tailwind
5. **Backend API Generation** - Express + FastAPI + OpenAPI + Postman
6. **Database Schema Generation** - SQL + Prisma + Mongoose
7. **Element Selector** - Click any element to modify it specifically

---

## 📖 How to Use Each Feature

### 1️⃣ Text-Only Generation (No Image Needed!)

**When to use:** You have a clear idea but no wireframe/diagram

**Steps:**
1. Launch CodeCanvas
2. Select your mode (UI, DevOps, Backend API, or Database)
3. **Don't upload an image** - leave it empty
4. In "Text Description" box, describe what you want:
   ```
   Example: "Create a pricing page with 3 tiers. Each tier has
   a card with feature list, monthly price, and sign-up button.
   Use a modern gradient background."
   ```
5. Click "SYNTHESIZE" button
6. Get production-ready code instantly!

**Pro Tip:** Write at least 50 characters for best results

---

### 2️⃣ Multi-Image Upload

**When to use:** You have multiple screens/pages to build into one app

**Steps:**
1. Switch to **UI Mode** (blue button)
2. Click or drag multiple images (up to 5) into the upload area
3. You'll see a thumbnail grid with your screens numbered 1-5
4. Optionally add text description: "Connect these with React Router"
5. Click "SYNTHESIZE INTERFACE"
6. Get a complete app with:
   - Navigation between screens
   - Shared components
   - Consistent layout
   - React Router implementation

**Example Use Cases:**
- Login → Dashboard → Settings flow
- Landing Page → Pricing → Checkout flow
- Multiple wireframes of different pages

---

### 3️⃣ Component Library Selection

**When to use:** You have a preferred React component library

**Steps:**
1. Select **UI Mode**
2. Scroll down to "Code Preferences" section
3. Click one of the Component Library buttons:
   - **Chakra UI** - Modern, accessible, composable
   - **Material-UI** - Google's Material Design
   - **shadcn/ui** - Radix primitives + Tailwind
4. Upload image or write description
5. Generated code will use your chosen library!

**Example Output:**
```jsx
// With Chakra UI selected:
import { Button, Box, Stack } from '@chakra-ui/react';

<Button colorScheme="blue" size="lg">
  Click Me
</Button>
```

---

### 4️⃣ CSS Framework Options

**When to use:** You want specific styling approach

**Steps:**
1. Select **UI Mode**
2. In "Code Preferences" section, choose CSS Framework:
   - **Bootstrap** - Traditional classes
   - **Styled Components** - CSS-in-JS
   - **CSS Modules** - Scoped stylesheets
   - **Tailwind** - (Default) Utility classes
3. Generate your UI

**Example Output:**
```jsx
// With Bootstrap selected:
<button className="btn btn-primary mb-3">
  Click Me
</button>

// With Styled Components:
const Button = styled.button`
  background: #007bff;
  color: white;
  padding: 12px 24px;
`;
```

**Pro Tip:** Can combine Component Library + CSS Framework
- Example: Material-UI + Styled Components

---

### 5️⃣ Backend API Generation

**When to use:** Need backend REST APIs with documentation

**Steps:**
1. Click **API** button (green, in top header)
2. Write API description:
   ```
   Example: "REST API for a blog. Endpoints: create post,
   get all posts, get post by ID, update post, delete post.
   Include JWT authentication and input validation."
   ```
3. Optionally add constraints:
   - ☑️ Authentication Required
   - ☑️ Input Validation
4. Click "GENERATE API"
5. You get **4 outputs:**
   - ✅ Express.js (TypeScript) server
   - ✅ FastAPI (Python) server
   - ✅ OpenAPI 3.0 specification
   - ✅ Postman collection

**What you can do with outputs:**
- Copy Express code → `npm install` dependencies → run it
- Copy FastAPI code → `pip install` dependencies → run it
- Import OpenAPI spec → Generate client SDKs
- Import Postman collection → Test all endpoints

---

### 6️⃣ Database Schema Generation

**When to use:** Need database schemas for your app

**Steps:**
1. Click **DB** button (orange, in top header)
2. Upload ER diagram OR write description:
   ```
   Example: "E-commerce database with Users, Products,
   Orders, OrderItems, and Categories tables.
   Users have multiple orders. Orders have multiple items.
   Products belong to categories."
   ```
3. Optionally add constraints:
   - ☑️ Audit Timestamps (created_at, updated_at)
   - ☑️ Foreign Key Indexes
4. Click "GENERATE SCHEMA"
5. You get **5 outputs:**
   - ✅ PostgreSQL DDL (CREATE TABLE statements)
   - ✅ Prisma schema (schema.prisma file)
   - ✅ Mongoose schemas (TypeScript)
   - ✅ Migration scripts
   - ✅ Seed data (sample inserts)

**What you can do:**
- Copy SQL → Run in PostgreSQL/MySQL
- Copy Prisma → `npx prisma generate` → Get type-safe client
- Copy Mongoose → Use in Node.js with MongoDB
- Run migrations → Set up database structure
- Run seed data → Get sample data for testing

---

### 7️⃣ Element Selector (Click-to-Edit!)

**When to use:** Want to modify specific elements precisely

**Steps:**
1. Generate any UI (UI mode or Replica mode)
2. Look at the **Modern Code preview** on the right
3. Click **"Select Element"** button (top of preview)
4. **Hover over elements** - they highlight with blue outline
5. **Click the element** you want to modify
6. Modal appears with element info and options:

**Quick Actions:**
- 🔤 **Change Text** - Update button/heading text
- 🎨 **Change Color** - Modify color scheme
- 📏 **Resize** - Make larger/smaller/full-width
- 📍 **Reposition** - Move to different location
- 📋 **Duplicate** - Create a copy
- ➕ **Add Similar** - Add new element nearby
- 🗑️ **Remove** - Delete the element
- ✏️ **Custom** - Write your own instruction

7. Choose action or write custom instruction
8. Click "Apply Change"
9. Only that element updates - rest of code unchanged!

**Example Use Cases:**
- Click logo → "Change text to 'MyBrand'"
- Click button → "Make it purple and larger"
- Click navbar → "Move to the bottom of page"
- Click card → "Duplicate this 3 times horizontally"

---

## 🎬 Complete Workflow Examples

### Example 1: Full-Stack Blog Application

**Step 1: Generate Frontend**
- Mode: UI
- Text: "Blog homepage with header, featured post hero section, grid of recent posts, and footer"
- Library: Material-UI
- Framework: Styled Components
- Generate → Get React app

**Step 2: Generate Backend API**
- Mode: Backend API
- Text: "REST API for blog with posts CRUD, comments CRUD, user authentication"
- Constraints: ✓ Authentication, ✓ Validation
- Generate → Get Express + FastAPI + OpenAPI + Postman

**Step 3: Generate Database**
- Mode: Database Schema
- Text: "Database with Users, Posts, Comments tables. Users have many posts. Posts have many comments."
- Constraints: ✓ Timestamps, ✓ Indexes
- Generate → Get SQL + Prisma + Mongoose + Migrations + Seeds

**Result: Complete full-stack application in 3 steps!**

---

### Example 2: Multi-Screen Mobile App Flow

**Setup:**
- Mode: UI
- Images: [splash.png, login.png, home.png, profile.png]
- Text: "Connect these screens with authentication flow and bottom tab navigation"

**Result:**
- Complete React app
- React Router with protected routes
- Bottom navigation bar
- Shared header component
- Authentication context
- Smooth transitions between screens

---

### Example 3: Precise UI Refinement

**Initial Generation:**
- Mode: UI
- Text: "E-commerce product listing page"
- Generate

**Refinements using Element Selector:**
1. Click "Select Element" → Click search bar
   - Choose "Reposition" → "Move to center of header"
2. Click product card → Choose "Change Color" → "Make it blue themed"
3. Click "Add to Cart" button → Choose "Change Text" → "Buy Now"
4. Click price tag → Custom: "Make the price bold and 2x larger"

**Result: Perfectly tailored UI in minutes!**

---

## 💡 Pro Tips

### Combining Features
- ✅ Text + Image: Use both for maximum accuracy
- ✅ Multiple Images + Text Instructions: "Connect screens with navigation"
- ✅ Component Library + CSS Framework: Mix and match
- ✅ Generate → Element Select → Refine → Perfect

### Best Practices

**For Text Descriptions:**
- Be specific: "3-column grid" not "some columns"
- Mention colors: "blue gradient background"
- Specify interactions: "dropdown menu", "tabs"
- Include data: "Show 6 product cards"

**For Multi-Image:**
- Number your screens logically
- Keep consistent style across screens
- Use clear, readable mockups
- Avoid very similar screens

**For Backend API:**
- List all endpoints clearly
- Specify authentication method (JWT/OAuth/Basic)
- Mention validation rules
- Include response codes if specific

**For Database:**
- Name all tables and relationships
- Specify cardinality (one-to-many, many-to-many)
- Mention special columns (soft deletes, timestamps)
- Include constraints (unique, not null)

---

## 🐛 Troubleshooting

### "No output generated"
- ✅ Provide either image OR text (both optional but need one)
- ✅ Write at least 50 characters in text description
- ✅ Check that API key is set in .env.local

### "Element Selector not working"
- ✅ Only works in UI and Replica modes
- ✅ Only works in Preview view (not Code view)
- ✅ Make sure preview loaded completely before clicking
- ✅ If iframe blocked, check browser console

### "Wrong library/framework used"
- ✅ Make sure you selected preference in "Code Preferences"
- ✅ Preferences are mutually exclusive (only one library at a time)
- ✅ Some preferences might be ignored if incompatible

### "Multi-image not merging screens"
- ✅ Upload all images at once (not one-by-one)
- ✅ Add text instruction: "Combine these into single app with navigation"
- ✅ Check that images are clear and distinct screens

---

## 🎓 Learning Path

**Beginner (Day 1):**
1. Try text-only generation
2. Generate simple UI from description
3. Use Element Selector to modify button

**Intermediate (Week 1):**
1. Upload multi-screen mockups
2. Try different component libraries
3. Generate backend API

**Advanced (Week 2):**
1. Combine frontend + backend + database
2. Use custom refinement instructions
3. Build complete full-stack app

**Expert (Month 1):**
1. Master Element Selector for precise edits
2. Use all 5 modes fluently
3. Combine features for complex workflows

---

## 🎯 Keyboard Shortcuts

- **Tab** - Switch between input fields
- **Ctrl/Cmd + Enter** - Synthesize (when in textarea)
- **Esc** - Close Element Selector modal
- **Ctrl/Cmd + K** - Focus text description

---

## 📞 Support

For issues or questions:
- Check [IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md) for technical details
- Review [README.md](./README.md) for setup instructions
- Report bugs at GitHub issues

---

## ⭐ Feature Highlights

| Feature | Old | New |
|---------|-----|-----|
| Input Methods | Image only | Image, Text, or Both |
| Modes | 3 (UI, DevOps, Replica) | 5 (+ API, Database) |
| Libraries | Tailwind only | 3 libraries + 4 frameworks |
| Outputs | 1-2 formats | Up to 5 formats |
| Editing | Chat refinement | Element selector + Chat |
| Images | Single | Up to 5 images |

---

**Happy Coding with CodeCanvas! 🎨✨**

Build anything from idea to production-ready code in minutes!
