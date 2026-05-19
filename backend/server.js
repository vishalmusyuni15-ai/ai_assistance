require('dotenv').config({ path: '../.env' }); // Load .env from root
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

// Route Imports
const authRoutes = require('./routes/authRoutes');
const aiRoutes = require('./routes/aiRoutes');
const visionRoutes = require('./routes/visionRoutes');

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 5001;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/vision', visionRoutes);

// Test Route
app.get('/', (req, res) => {
    res.send('JARVIS Core Systems Online.');
});

// Database Connection
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/jarvis_db')
    .then(() => {
        console.log('MongoDB Connected to JARVIS Core.');

        const server = app.listen(PORT, () => {
            console.log(`JARVIS Server running on port ${PORT}`);
        });

        server.on('error', (error) => {
            if (error.code === 'EADDRINUSE') {
                console.error(`Port ${PORT} is already in use. Close the existing process or change PORT in .env.`);
                process.exit(1);
            } else {
                console.error('Server error:', error);
            }
        });

        const shutdown = async (signal) => {
            console.log(`Received ${signal}. Shutting down gracefully...`);
            server.close(async (err) => {
                if (err) {
                    console.error('Error while closing server:', err);
                    process.exit(1);
                }
                try {
                    await mongoose.connection.close(false);
                    console.log('MongoDB connection closed.');
                    process.exit(0);
                } catch (closeErr) {
                    console.error('Error closing MongoDB connection:', closeErr);
                    process.exit(1);
                }
            });
        };

        process.on('SIGINT', () => shutdown('SIGINT'));
        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.once('SIGUSR2', () => {
            shutdown('SIGUSR2');
            process.kill(process.pid, 'SIGUSR2');
        });
    })
    .catch((err) => {
        console.error('Database connection error:', err);
    });
