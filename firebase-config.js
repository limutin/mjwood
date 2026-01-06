// Firebase Configuration
// TODO: Replace with your actual Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyC8ordtqcjstKvqtoyJEAAU_SI9ngiU6nc",
  authDomain: "mjwoodfurniture-c8b0a.firebaseapp.com",
  projectId: "mjwoodfurniture-c8b0a",
  storageBucket: "mjwoodfurniture-c8b0a.firebasestorage.app",
  messagingSenderId: "905553886920",
  appId: "1:905553886920:web:84d6bd0b9fc07fafd8effd",
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize Firestore
const db = firebase.firestore();

// Export for use in app.js
window.db = db;
