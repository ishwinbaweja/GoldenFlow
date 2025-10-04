# Overview

SwiftPermit is an AI-powered permit automation website designed to streamline the building permit review process. The application allows users to upload permit documents (PDFs, DWG, DXF files) and receive automated compliance checks through multiple AI agents that simulate different city departments (zoning, fire safety, accessibility, building codes). The system provides transparent, auditable reports with clear reasoning and code references to help accelerate permit approvals while maintaining regulatory compliance.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The frontend is built as a modern React single-page application using:
- **React 18** with TypeScript for type safety and developer experience
- **Vite** as the build tool and development server for fast hot reloading
- **Wouter** for lightweight client-side routing
- **Tailwind CSS** for utility-first styling with custom design tokens
- **shadcn/ui** component library built on Radix UI primitives for accessible, customizable components
- **TanStack Query** for server state management, caching, and API synchronization

The application follows a component-based architecture with clear separation between UI components, pages, and business logic. Components are organized into feature-specific modules (navigation, hero section, upload functionality, etc.) with shared UI components in a dedicated directory.

## Backend Architecture
The backend implements a Node.js/Express server with:
- **Express.js** framework for HTTP server and API routing
- **TypeScript** for type safety across the entire stack
- **File upload handling** using Multer middleware with validation for PDF, DWG, and DXF files
- **In-memory storage** as the default data layer with interface abstraction for future database integration
- **RESTful API design** for file uploads and analysis operations

The server architecture separates concerns through dedicated modules for routing, storage operations, and development tooling integration.

## Data Storage Solutions
Currently implements an in-memory storage system with a well-defined interface (`IStorage`) that abstracts data operations for:
- User management (creation, retrieval by ID/username)
- File management (upload, retrieval, deletion)
- Analysis report tracking (creation, updates, status management)

The storage interface is designed to be easily replaced with a persistent database solution (PostgreSQL with Drizzle ORM is configured but not yet implemented).

## Authentication and Authorization
The application includes basic user schema definitions and storage interfaces for authentication, though the current implementation appears to focus primarily on the file upload and analysis workflow. Authentication mechanisms are prepared but not fully implemented in the current codebase.

## File Processing and Analysis
The system implements a multi-step file processing pipeline:
1. **File validation** - Ensures uploaded files are valid PDF, DWG, or DXF formats with size limits
2. **Metadata extraction** - Captures file information (name, size, type, upload timestamp)
3. **Analysis workflow** - Processes files through AI agents (implementation details abstracted)
4. **Report generation** - Creates detailed compliance reports with status tracking

# External Dependencies

## UI and Component Libraries
- **@radix-ui/* packages** - Accessible, unstyled UI primitives for building the component system
- **Tailwind CSS** - Utility-first CSS framework for styling
- **Lucide React** - Icon library for consistent iconography
- **React Icons** - Additional icon sets (FontAwesome)

## Data Management
- **TanStack React Query** - Server state management and caching
- **React Hook Form** with **@hookform/resolvers** - Form handling and validation
- **Zod** - Runtime type validation and schema definition

## Backend Services
- **Multer** - File upload middleware for Express
- **Express** - Web application framework
- **date-fns** - Date utility library

## Database and ORM (Configured)
- **Drizzle ORM** - Type-safe SQL ORM
- **@neondatabase/serverless** - Serverless PostgreSQL client
- **drizzle-zod** - Integration between Drizzle and Zod for schema validation

## Development Tools
- **Vite** - Build tool and development server
- **TypeScript** - Type checking and enhanced developer experience
- **@replit/* plugins** - Replit-specific development enhancements (error overlays, dev banners)

## File Processing
The application is configured to handle architectural and permit document formats (PDF, DWG, DXF) with validation and processing capabilities for the AI-powered compliance checking workflow.