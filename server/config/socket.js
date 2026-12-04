const { Server } = require('socket.io');

let ioInstance = null;

const initSocket = (httpServer) => {
    ioInstance = new Server(httpServer, {
        cors: {
            origin: process.env.CLIENT_URL || 'http://localhost:5173',
            methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
            credentials: true,
        },
    });

    ioInstance.on('connection', (socket) => {
        socket.on('join', (userId) => {
            if (userId) {
                socket.join(`user_${userId}`);
            }
        });
    });

    return ioInstance;
};

const emitToUser = (userId, event, payload) => {
    if (ioInstance && userId) {
        ioInstance.to(`user_${userId.toString()}`).emit(event, payload);
    }
};

module.exports = { initSocket, emitToUser };
