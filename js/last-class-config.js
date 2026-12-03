// HTTPS relay avoids direct WebRTC/UDP connections between classroom networks.
window.LAST_CLASS_RELAY_URL = window.LAST_CLASS_RELAY_URL || 'https://last-class-relay-jihun.gamesandlifeai.chatgpt.site';
// Set LAST_CLASS_RELAY_URL to null AFTER this file only for a deliberate legacy PeerJS deployment.
// Existing Wheel / Race / Board / Crane networking is unaffected.
// For a restricted campus network, configure your own PeerServer and TURN relay here.
// Do not put private TURN credentials in a public repository; use short-lived credentials.
// window.LAST_CLASS_PEER_OPTIONS = {
//   host: 'your-peer-server.example', port: 443, path: '/peerjs', secure: true,
//   config: { iceServers: [ { urls: 'stun:stun.l.google.com:19302' } ] }
// };
