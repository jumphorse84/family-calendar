// 백그라운드에서 푸시 메시지를 수신하기 위한 서비스 워커
importScripts('https://www.gstatic.com/firebasejs/10.9.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.9.0/firebase-messaging-compat.js');

// 앱의 Firebase 설정과 동일하게 맞춰주세요
const firebaseConfig = {
    apiKey: "AIzaSyAMFpUSlCUB9WeGQb0lXj61od8NOXztzSE",
    authDomain: "family-65e50.firebaseapp.com",
    projectId: "family-65e50",
    storageBucket: "family-65e50.firebasestorage.app",
    messagingSenderId: "409153827395",
    appId: "1:409153827395:web:da2551da6bc28d16679af6"
};

firebase.initializeApp(firebaseConfig);

const messaging = firebase.messaging();

// 백그라운드 메시지 수신 처리
messaging.onBackgroundMessage((payload) => {
    console.log('[firebase-messaging-sw.js] Received background message ', payload);
    const notificationTitle = payload.notification.title || '새로운 알림이 도착했습니다.';
    const notificationOptions = {
        body: payload.notification.body,
        icon: '/icon.png', // 앱 아이콘 경로 설정 필요
        data: payload.data
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
});
