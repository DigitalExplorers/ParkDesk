# ParkDesk - Parking Management Software

A modern parking management system built with React, TypeScript, and GraphQL.

## Project Structure

This is the frontend application for ParkDesk, a comprehensive parking management solution.

## Getting Started

### Prerequisites

- Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

### Installation

```sh
# Step 1: Clone the repository
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory
cd parking-frontend

# Step 3: Install dependencies
npm install

# Step 4: Start the development server
npm run dev
```

The application will be available at `http://localhost:8080`

## Technologies

This project is built with:

- **Vite** - Fast build tool and dev server
- **TypeScript** - Type-safe JavaScript
- **React** - UI framework
- **shadcn-ui** - Component library
- **Tailwind CSS** - Utility-first CSS framework
- **GraphQL** - API query language
- **Apollo Client** - GraphQL client

## Development

### Environment Variables

Create a `.env` file in the root directory with the following variables:

```
VITE_GRAPHQL_ENDPOINT=<your-graphql-endpoint>
```

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build locally

## Deployment

The application is deployed to AWS S3 with CloudFront CDN.

To deploy:

```sh
./deploy.sh
```

## License

Proprietary - All rights reserved
