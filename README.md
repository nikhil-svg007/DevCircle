# DevCircle

DevCircle is a robust, feature-rich developer community platform designed for professionals to connect, share ideas, and build their networks. Built on the MERN stack (MongoDB, Express, React, Node.js), this application features real-time interactions, personalized feeds, and a polished dark-themed user interface.

## Features

- **User Authentication:** Secure login and registration.
- **Personalized Feed:** View posts from developers you follow.
- **Real-time Interactions:** Powered by Socket.io for instant updates.
- **Media Handling:** Seamless image uploads and management.
- **User Profiles:** Customizable profiles showcasing skills, bio, and GitHub links.
- **Follow System:** Connect with other developers.
- **Dark Mode UI:** A professional and sleek dark-themed interface.

## Tech Stack

### Frontend
- React.js
- Tailwind CSS
- Vite

### Backend
- Node.js
- Express.js
- MongoDB
- Socket.io
- JWT Authentication

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- MongoDB instance (local or Atlas)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/nikhil-svg007/DevCircle.git
   ```

2. Install dependencies for the server:
   ```bash
   cd server
   npm install
   ```

3. Install dependencies for the client:
   ```bash
   cd ../client
   npm install
   ```

### Environment Variables

Create a `.env` file in the `server` directory and configure the following variables:
```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

### Running the Application

1. Start the backend server (from the `server` directory):
   ```bash
   npm start
   ```

2. Start the frontend development server (from the `client` directory):
   ```bash
   npm run dev
   ```

## License

This project is open-source and available under the MIT License.
