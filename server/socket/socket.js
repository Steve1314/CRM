module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    // Join a private room for the user to receive targeted notifications
    socket.on('join_user_room', (userId) => {
      socket.join(`user_${userId}`);
      console.log(`User joined private room: user_${userId}`);
    });

    socket.on('join_lead', (leadId) => {
      socket.join(`lead_${leadId}`);
    });

    socket.on('leave_lead', (leadId) => {
      socket.leave(`lead_${leadId}`);
    });

    socket.on('disconnect', () => {
      console.log('User disconnected');
    });
  });
};
