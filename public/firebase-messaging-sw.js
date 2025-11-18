importScripts('https://www.gstatic.com/firebasejs/8.10.1/firebase-app.js');
importScripts('https://www.gstatic.com/firebasejs/8.10.1/firebase-messaging.js');
// // Initialize the Firebase app in the service worker by passing the generated config


// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
    apiKey: "AIzaSyA8zOW9VpVHzrP0NEG4I4IOdXLZ9Oe5l90",
    authDomain: "dubaiza.firebaseapp.com",
    projectId: "dubaiza",
    storageBucket: "dubaiza.firebasestorage.app",
    messagingSenderId: "996482238170",
    appId: "1:996482238170:web:589b6a676fd483bde307e3",
    measurementId: "G-LB3XNBPR97"
  };

firebase?.initializeApp(firebaseConfig)

// Retrieve firebase messaging
const messaging = firebase.messaging();

self.addEventListener('install', function (event) {
    console.log('Hello world from the Service Worker :call_me_hand:');
});


