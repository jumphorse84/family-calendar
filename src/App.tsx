import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Calendar as CalendarIcon, Plus, Baby, ChevronLeft, ChevronRight, User, UserCircle, Search, X, MessageSquare, Users, Moon, Sun, BarChart3, Share2, CheckSquare, Square, Printer, Cloud, CloudRain, CloudSnow, CloudLightning, CloudDrizzle, Settings, CalendarDays, Clock, Info, Trash2, Palette } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

// Firebase SDK 불러오기
import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from "firebase/auth";
import { getFirestore, collection, onSnapshot, addDoc, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { getMessaging, getToken, onMessage } from "firebase/messaging";

// @ts-ignore
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {
  apiKey: "AIzaSyAMFpUSlCUB9WeGQb0lXj61od8NOXztzSE",
  authDomain: "family-65e50.firebaseapp.com",
  projectId: "family-65e50",
  storageBucket: "family-65e50.firebasestorage.app",
  messagingSenderId: "409153827395",
  appId: "1:409153827395:web:da2551da6bc28d16679af6",
  measurementId: "G-4WX23GYBWY"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const messaging = getMessaging(app);
// @ts-ignore
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-family-app';

// 2026년 법정공휴일 및 대체공휴일 데이터
const HOLIDAYS: Record<string, string> = {
  '2026-01-01': '신정', '2026-02-16': '설날 연휴', '2026-02-17': '설날', '2026-02-18': '설날 연휴',
  '2026-03-01': '삼일절', '2026-03-02': '대체공휴일', '2026-05-05': '어린이날', '2026-05-24': '부처님오신날',
  '2026-05-25': '대체공휴일', '2026-06-03': '지방선거일', '2026-06-06': '현충일', '2026-08-15': '광복절',
  '2026-08-17': '대체공휴일', '2026-09-24': '추석 연휴', '2026-09-25': '추석', '2026-09-26': '추석 연휴',
  '2026-10-03': '개천절', '2026-10-05': '대체공휴일', '2026-10-09': '한글날', '2026-12-25': '성탄절'
};

// DB가 비어있을 때 최초 1회 저장할 가족 학사일정 기본 데이터 (가족 공통 제외)
const INITIAL_EVENTS = [
  // 석관중
  { startDate: '2026-03-03', endDate: '2026-03-03', title: '석관중 시업식 및 입학식', category: '아빠(석관중)' },
  { startDate: '2026-04-29', endDate: '2026-04-30', title: '석관중 2,3학년 중간고사 등', category: '아빠(석관중)' },
  { startDate: '2026-05-01', endDate: '2026-05-01', title: '석관중 재량휴업일', category: '아빠(석관중)' },
  { startDate: '2026-05-04', endDate: '2026-05-04', title: '석관중 재량휴업일', category: '아빠(석관중)' },
  { startDate: '2026-05-20', endDate: '2026-05-22', title: '석관중 2학년 수련회/체험활동', category: '아빠(석관중)' },
  { startDate: '2026-07-01', endDate: '2026-07-03', title: '석관중 기말고사 및 교내체험', category: '아빠(석관중)' },
  { startDate: '2026-07-21', endDate: '2026-07-21', title: '석관중 여름방학식', category: '아빠(석관중)' },
  { startDate: '2026-07-22', endDate: '2026-08-17', title: '석관중 여름방학', category: '아빠(석관중)' },
  { startDate: '2026-08-18', endDate: '2026-08-18', title: '석관중 2학기 개학식', category: '아빠(석관중)' },
  { startDate: '2026-10-08', endDate: '2026-10-08', title: '석관중 체육대회', category: '아빠(석관중)' },
  { startDate: '2026-10-26', endDate: '2026-10-28', title: '석관중 1,2학년 중간/3학년 기말', category: '아빠(석관중)' },
  { startDate: '2026-11-19', endDate: '2026-11-19', title: '석관중 대학수학능력시험', category: '아빠(석관중)' },
  { startDate: '2026-11-20', endDate: '2026-11-20', title: '석관중 재량휴업일', category: '아빠(석관중)' },
  { startDate: '2026-12-21', endDate: '2026-12-23', title: '석관중 기말고사 및 교외체험', category: '아빠(석관중)' },
  { startDate: '2027-01-08', endDate: '2027-01-08', title: '석관중 종업식 및 졸업식', category: '아빠(석관중)' },
  { startDate: '2027-01-09', endDate: '2027-02-28', title: '석관중 겨울방학', category: '아빠(석관중)' },
  // 광운인지고
  { startDate: '2026-03-03', endDate: '2026-03-03', title: '광운인지고 시업식 및 입학식', category: '엄마(광운인지고)' },
  { startDate: '2026-03-24', endDate: '2026-03-24', title: '광운인지고 전국연합학력평가', category: '엄마(광운인지고)' },
  { startDate: '2026-04-29', endDate: '2026-04-30', title: '광운인지고 2,3학년 중간고사', category: '엄마(광운인지고)' },
  { startDate: '2026-05-01', endDate: '2026-05-01', title: '광운인지고 재량휴업일', category: '엄마(광운인지고)' },
  { startDate: '2026-05-04', endDate: '2026-05-04', title: '광운인지고 재량휴업일', category: '엄마(광운인지고)' },
  { startDate: '2026-05-20', endDate: '2026-05-22', title: '광운인지고 2학년 수련회/체험', category: '엄마(광운인지고)' },
  { startDate: '2026-07-01', endDate: '2026-07-03', title: '광운인지고 기말고사/교내체험', category: '엄마(광운인지고)' },
  { startDate: '2026-07-21', endDate: '2026-07-21', title: '광운인지고 여름방학식', category: '엄마(광운인지고)' },
  { startDate: '2026-07-22', endDate: '2026-08-17', title: '광운인지고 여름방학', category: '엄마(광운인지고)' },
  { startDate: '2026-08-18', endDate: '2026-08-18', title: '광운인지고 2학기 개학식', category: '엄마(광운인지고)' },
  { startDate: '2026-09-02', endDate: '2026-09-02', title: '광운인지고 모의평가', category: '엄마(광운인지고)' },
  { startDate: '2026-10-08', endDate: '2026-10-08', title: '광운인지고 체육대회', category: '엄마(광운인지고)' },
  { startDate: '2026-10-26', endDate: '2026-10-28', title: '광운인지고 1,2 중간/3 기말', category: '엄마(광운인지고)' },
  { startDate: '2026-11-19', endDate: '2026-11-19', title: '광운인지고 수능', category: '엄마(광운인지고)' },
  { startDate: '2026-11-20', endDate: '2026-11-20', title: '광운인지고 재량휴업일', category: '엄마(광운인지고)' },
  { startDate: '2026-12-21', endDate: '2026-12-23', title: '광운인지고 기말고사/교외체험', category: '엄마(광운인지고)' },
  { startDate: '2027-01-08', endDate: '2027-01-08', title: '광운인지고 종업식 및 졸업식', category: '엄마(광운인지고)' },
  { startDate: '2027-01-09', endDate: '2027-02-28', title: '광운인지고 겨울방학', category: '엄마(광운인지고)' },
  // 장월초
  { startDate: '2026-03-03', endDate: '2026-03-03', title: '장월초 시업식 및 입학식', category: '아이들 (장월초)' },
  { startDate: '2026-05-01', endDate: '2026-05-01', title: '장월초 자율휴업일 1차 (노동절)', category: '아이들 (장월초)' },
  { startDate: '2026-05-04', endDate: '2026-05-04', title: '장월초 자율휴업일 2차 (어린이날 연계)', category: '아이들 (장월초)' },
  { startDate: '2026-07-23', endDate: '2026-07-23', title: '장월초 여름방학식', category: '아이들 (장월초)' },
  { startDate: '2026-07-24', endDate: '2026-08-12', title: '장월초 여름방학 (20일) 🍉', category: '아이들 (장월초)' },
  { startDate: '2026-08-13', endDate: '2026-08-13', title: '장월초 2학기 개학식', category: '아이들 (장월초)' },
  { startDate: '2026-11-02', endDate: '2026-11-02', title: '장월초 자율휴업일 3차 (개교기념일)', category: '아이들 (장월초)' },
  { startDate: '2026-12-31', endDate: '2026-12-31', title: '장월초 졸업식 및 종업식', category: '아이들 (장월초)' },
  { startDate: '2027-01-01', endDate: '2027-02-28', title: '장월초 겨울 및 학년말 방학 ⛄', category: '아이들 (장월초)' },
];

const COLOR_STYLES: Record<string, any> = {
  rose: { bar: 'bg-rose-500 text-white', bg: 'bg-rose-50 dark:bg-rose-900/30', text: 'text-rose-700 dark:text-rose-300', border: 'border-rose-200 dark:border-rose-800', button: 'bg-rose-500' },
  teal: { bar: 'bg-teal-500 text-white', bg: 'bg-teal-50 dark:bg-teal-900/30', text: 'text-teal-700 dark:text-teal-300', border: 'border-teal-200 dark:border-teal-800', button: 'bg-teal-500' },
  purple: { bar: 'bg-purple-500 text-white', bg: 'bg-purple-50 dark:bg-purple-900/30', text: 'text-purple-700 dark:text-purple-300', border: 'border-purple-200 dark:border-purple-800', button: 'bg-purple-500' },
  orange: { bar: 'bg-orange-500 text-white', bg: 'bg-orange-50 dark:bg-orange-900/30', text: 'text-orange-700 dark:text-orange-300', border: 'border-orange-200 dark:border-orange-800', button: 'bg-orange-500' },
  blue: { bar: 'bg-blue-500 text-white', bg: 'bg-blue-50 dark:bg-blue-900/30', text: 'text-blue-700 dark:text-blue-300', border: 'border-blue-200 dark:border-blue-800', button: 'bg-blue-500' },
  green: { bar: 'bg-green-500 text-white', bg: 'bg-green-50 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-300', border: 'border-green-200 dark:border-green-800', button: 'bg-green-500' },
  amber: { bar: 'bg-amber-500 text-white', bg: 'bg-amber-50 dark:bg-amber-900/30', text: 'text-amber-700 dark:text-amber-300', border: 'border-amber-200 dark:border-amber-800', button: 'bg-amber-500' },
  indigo: { bar: 'bg-indigo-500 text-white', bg: 'bg-indigo-50 dark:bg-indigo-900/30', text: 'text-indigo-700 dark:text-indigo-300', border: 'border-indigo-200 dark:border-indigo-800', button: 'bg-indigo-500' },
  pink: { bar: 'bg-pink-500 text-white', bg: 'bg-pink-50 dark:bg-pink-900/30', text: 'text-pink-700 dark:text-pink-300', border: 'border-pink-200 dark:border-pink-800', button: 'bg-pink-500' },
  gray: { bar: 'bg-gray-500 text-white', bg: 'bg-gray-50 dark:bg-gray-900/30', text: 'text-gray-700 dark:text-gray-300', border: 'border-gray-200 dark:border-gray-800', button: 'bg-gray-500' }
};

// 날씨 아이콘 매핑 함수
const getWeatherIcon = (main: string) => {
  switch (main) {
    case 'Clear': return <Sun size={14} className="text-orange-500" />;
    case 'Clouds': return <Cloud size={14} className="text-gray-400" />;
    case 'Rain': return <CloudRain size={14} className="text-blue-500" />;
    case 'Drizzle': return <CloudDrizzle size={14} className="text-blue-400" />;
    case 'Thunderstorm': return <CloudLightning size={14} className="text-yellow-500" />;
    case 'Snow': return <CloudSnow size={14} className="text-blue-200" />;
    default: return null;
  }
};

export default function App() {
  const [events, setEvents] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const hasCheckedSeed = useRef(false);

  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const [currentMonthView, setCurrentMonthView] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(todayStr); // 초기 선택 날짜

  const [newStartDate, setNewStartDate] = useState(selectedDate);
  const [newEndDate, setNewEndDate] = useState(selectedDate);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('가족 공통');
  const [isYearly, setIsYearly] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [filters, setFilters] = useState<string[]>(['가족 공통', '아빠(석관중)', '엄마(광운인지고)', '아이들 (장월초)']);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // 다크 모드
  const [isDarkMode, setIsDarkMode] = useState(false);
  useEffect(() => {
    if (isDarkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [isDarkMode]);

  // 통계 모달
  const [isStatsOpen, setIsStatsOpen] = useState(false);

  // 댓글 입력 상태
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  // 체크리스트 입력 상태
  const [checklistInputs, setChecklistInputs] = useState<Record<string, string>>({});

  // 색상 커스텀 상태
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [categoryColors, setCategoryColors] = useState<Record<string, string>>({
    '가족 공통': 'rose',
    '아빠(석관중)': 'teal',
    '엄마(광운인지고)': 'purple',
    '아이들 (장월초)': 'orange'
  });

  const colorOptions = ['rose', 'teal', 'purple', 'orange', 'blue', 'green', 'amber', 'indigo', 'pink'];

  // 날씨 데이터 상태
  const [weatherData, setWeatherData] = useState<Record<string, { temp: number, icon: string, description: string }>>({});

  // Firebase Auth 초기화
  useEffect(() => {
    const initAuth = async () => {
      try {
        // @ts-ignore
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          // @ts-ignore
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Auth init error:", error);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  // 카카오 SDK 초기화
  useEffect(() => {
    // window.Kakao가 존재하고 초기화되지 않은 경우에만 초기화
    // 실제 서비스에서는 YOUR_JAVASCRIPT_KEY 부분에 카카오 발급 키를 넣어야 합니다.
    const kakaoAppKey = 'YOUR_JAVASCRIPT_KEY'; // TODO: 실제 발급받은 JavaScript 키로 교체 필요

    // @ts-ignore
    if (window.Kakao && !window.Kakao.isInitialized()) {
      try {
        // @ts-ignore
        window.Kakao.init(kakaoAppKey);
      } catch (e) {
        console.error("Kakao Init Error", e);
      }
    }
  }, []);

  // Firebase 푸시 알림 (FCM) 권한 요청 및 이벤트 등록
  useEffect(() => {
    const requestNotificationPermission = async () => {
      try {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          // TODO: 실제 VAPID 키로 교체 필요. (Firebase Console -> Project Settings -> Cloud Messaging -> Web configuration)
          const vapidKey = 'YOUR_PUBLIC_VAPID_KEY_HERE';
          const currentToken = await getToken(messaging, { vapidKey });

          if (currentToken) {
            console.log('✅ FCM Token:', currentToken);
            // TODO: 필요시 얻은 토큰을 Firestore 사용자 문서에 저장
          } else {
            console.log('No registration token available. Request permission to generate one.');
          }
        } else {
          console.log('Notification permission not granted.');
        }
      } catch (error) {
        console.error('An error occurred while retrieving token. ', error);
      }
    };

    requestNotificationPermission();

    // 포그라운드(앱이 열려있을 때) 알림 수신
    const unsubscribeMessage = onMessage(messaging, (payload) => {
      console.log('Message received. ', payload);
      // 간단한 알림 팝업이나 화면 상단 토스트 메시지 등을 띄울 수 있음
      alert(`[새 알림] ${payload.notification?.title}\n${payload.notification?.body}`);
    });

    return () => unsubscribeMessage();
  }, []);

  // 날씨 데이터 가져오기 (OpenWeatherMap 5 day forecast)
  useEffect(() => {
    const fetchWeather = async () => {
      // 실제 OpenWeatherMap API 키 적용 완료
      const apiKey = 'f4bb484b6ba6a8922496ccb942c70df0';
      if (!apiKey) return; // 키가 없으면 실행 안 함

      const city = 'Seoul';
      try {
        const res = await fetch(`https://api.openweathermap.org/data/2.5/forecast?q=${city}&units=metric&lang=kr&appid=${apiKey}`);
        if (!res.ok) throw new Error('Weather fetch failed');
        const data = await res.json();

        const newWeatherData: Record<string, any> = {};

        // 3시간 단위 데이터 중 매일 낮 12시(또는 가까운 시간) 데이터 1개만 추출
        data.list.forEach((item: any) => {
          const dateStr = item.dt_txt.split(' ')[0]; // "2026-03-03"
          // 이미 해당 날짜 데이터가 있으면 스킵하거나, 시간이 "12:00:00"인 경우 우선 저장
          if (!newWeatherData[dateStr] || item.dt_txt.includes('12:00:00')) {
            newWeatherData[dateStr] = {
              temp: Math.round(item.main.temp),
              icon: item.weather[0].main, // "Clear", "Clouds", "Rain" 등
              description: item.weather[0].description
            };
          }
        });

        setWeatherData(newWeatherData);
      } catch (err) {
        console.error('Failed to fetch weather:', err);
      }
    };

    fetchWeather();
  }, []);

  // Firestore 실시간 데이터 구독
  useEffect(() => {
    if (!user) return;
    const eventsRef = collection(db, 'artifacts', appId, 'public', 'data', 'familyEvents');

    const unsubscribe = onSnapshot(eventsRef, (snapshot) => {
      if (snapshot.empty && !hasCheckedSeed.current) {
        // DB가 비어있으면 초기 세팅용 데이터를 자동으로 추가
        hasCheckedSeed.current = true;
        INITIAL_EVENTS.forEach(evt => addDoc(eventsRef, evt));
      } else {
        hasCheckedSeed.current = true;
        const fetchedEvents = snapshot.docs.map(doc => ({
          dbId: doc.id,
          ...doc.data()
        }));
        setEvents(fetchedEvents);
      }
    }, (error) => {
      console.error("Firestore snapshot error:", error);
    });

    return () => unsubscribe();
  }, [user]);

  // 날짜 선택 시 폼의 날짜도 동기화
  useEffect(() => {
    setNewStartDate(selectedDate);
    setNewEndDate(selectedDate);
  }, [selectedDate]);

  // 달력 관련 계산 로직
  const year = currentMonthView.getFullYear();
  const month = currentMonthView.getMonth(); // 0 ~ 11
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0(일) ~ 6(토)
  const blanks = Array(firstDayOfMonth).fill(null);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  // 이전/다음 달 이동
  const prevMonth = () => setCurrentMonthView(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentMonthView(new Date(year, month + 1, 1));
  const goToToday = () => {
    setCurrentMonthView(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(todayStr);
  };

  // 날짜 포맷팅 (YYYY-MM-DD)
  const formatDateStr = (y: number, m: number, d: number) => {
    return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  };

  // 포맷팅 된 날짜 표시용 함수
  const formatDisplayDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const daysArr = ['일', '월', '화', '수', '목', '금', '토'];
    return `${d.getMonth() + 1}/${d.getDate()}(${daysArr[d.getDay()]})`;
  };

  // 매년 반복 일정 처리 및 필터링 적용
  const processedEvents = useMemo(() => {
    const currentYear = currentMonthView.getFullYear();
    let result: any[] = [];

    events.forEach(evt => {
      if (!filters.includes(evt.category)) return; // 필터링

      if (evt.isYearly) {
        // 매년 반복인 경우 현재 보고 있는 연도로 날짜 변경
        const startMonthDay = evt.startDate.substring(4);
        const endMonthDay = evt.endDate.substring(4);
        result.push({
          ...evt,
          startDate: `${currentYear}${startMonthDay}`,
          endDate: `${currentYear}${endMonthDay}`,
          originalYear: evt.startDate.substring(0, 4)
        });
      } else {
        result.push(evt);
      }
    });

    return result.sort((a, b) => {
      const startDiff = new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
      if (startDiff !== 0) return startDiff;
      return new Date(b.endDate).getTime() - new Date(a.endDate).getTime();
    });
  }, [events, currentMonthView, filters]);

  const sortedEvents = processedEvents;

  // D-Day 계산
  const upcomingEvent = useMemo(() => {
    const futureEvents = processedEvents.filter(e => e.startDate >= todayStr);
    if (futureEvents.length === 0) return null;

    const nextEvent = futureEvents[0];
    const diffTime = new Date(nextEvent.startDate).getTime() - new Date(todayStr).getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return { ...nextEvent, dDay: diffDays };
  }, [processedEvents, todayStr]);

  // 검색 결과
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return events.filter(e => e.title.toLowerCase().includes(searchQuery.toLowerCase())).sort((a, b) => {
      return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
    });
  }, [events, searchQuery]);

  // 일정 추가 로직 (Firestore)
  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !user) return;

    if (newStartDate > newEndDate) {
      setErrorMessage('종료일은 시작일보다 빠를 수 없습니다.');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    const newEvent = {
      startDate: newStartDate,
      endDate: newEndDate,
      title: newTitle.trim(),
      category: newCategory,
      isYearly: isYearly,
      comments: [], // 댓글 배열 초기화
      checklists: [] // 체크리스트 배열 초기화
    };

    try {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'familyEvents'), newEvent);
      setNewTitle('');
      setIsYearly(false);
    } catch (err) {
      console.error("Error adding doc:", err);
    }
  };

  // 댓글 추가 로직
  const handleAddComment = async (dbId: string) => {
    const commentText = commentInputs[dbId]?.trim();
    if (!commentText || !user) return;

    const event = events.find(e => e.dbId === dbId);
    if (!event) return;

    const newComments = [...(event.comments || []), { text: commentText, createdAt: new Date().toISOString() }];

    try {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'familyEvents', dbId), {
        comments: newComments
      });
      setCommentInputs(prev => ({ ...prev, [dbId]: '' }));
    } catch (err) {
      console.error("Error adding comment:", err);
    }
  };

  // 일정 삭제 로직 (Firestore)
  const handleDeleteEvent = async (dbId: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'familyEvents', dbId));
    } catch (err) {
      console.error("Error deleting doc:", err);
    }
  };

  // 카카오톡 공유 로직
  const handleKakaoShare = (event: any) => {
    // @ts-ignore
    if (!window.Kakao || !window.Kakao.isInitialized()) {
      alert('카카오톡 공유 기능을 초기화할 수 없습니다. 설정(앱키)을 확인해주세요.');
      return;
    }

    const isOneDay = event.startDate === event.endDate;
    const dateStr = isOneDay
      ? formatDisplayDate(event.startDate)
      : `${formatDisplayDate(event.startDate)} ~ ${formatDisplayDate(event.endDate)}`;

    // @ts-ignore
    window.Kakao.Share.sendDefault({
      objectType: 'text',
      text: `[가족일정: ${event.category}]\n📅 ${event.title}\n⏰ ${dateStr}`,
      link: {
        mobileWebUrl: window.location.href,
        webUrl: window.location.href,
      },
      buttonTitle: '일정 확인하기',
    });
  };

  // 체크리스트 추가 로직
  const handleAddChecklist = async (dbId: string) => {
    const text = checklistInputs[dbId]?.trim();
    if (!text || !user) return;

    const event = events.find(e => e.dbId === dbId);
    if (!event) return;

    const newChecklists = [...(event.checklists || []), { id: Date.now().toString(), text, isDone: false }];

    try {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'familyEvents', dbId), {
        checklists: newChecklists
      });
      setChecklistInputs(prev => ({ ...prev, [dbId]: '' }));
    } catch (err) {
      console.error("Error adding checklist:", err);
    }
  };

  // 체크리스트 토글 로직
  const handleToggleChecklist = async (dbId: string, checklistId: string) => {
    if (!user) return;

    const event = events.find(e => e.dbId === dbId);
    if (!event) return;

    const newChecklists = (event.checklists || []).map((item: any) =>
      item.id === checklistId ? { ...item, isDone: !item.isDone } : item
    );

    try {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'familyEvents', dbId), {
        checklists: newChecklists
      });
    } catch (err) {
      console.error("Error toggling checklist:", err);
    }
  };

  // 체크리스트 삭제 로직
  const handleDeleteChecklist = async (dbId: string, checklistId: string) => {
    if (!user) return;

    const event = events.find(e => e.dbId === dbId);
    if (!event) return;

    const newChecklists = (event.checklists || []).filter((item: any) => item.id !== checklistId);

    try {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'familyEvents', dbId), {
        checklists: newChecklists
      });
    } catch (err) {
      console.error("Error deleting checklist:", err);
    }
  };
  // 카테고리별 스타일 반환 (동적 색상 적용)
  const getCategoryStyle = (category: string, type = 'full') => {
    const color = categoryColors[category] || 'gray';
    const styles = COLOR_STYLES[color] || COLOR_STYLES['gray'];

    let icon = <CalendarIcon size={16} />;
    if (category === '가족 공통') icon = <Users size={16} />;
    else if (category.includes('아빠')) icon = <User size={16} />;
    else if (category.includes('엄마')) icon = <UserCircle size={16} />;
    else if (category.includes('아이들')) icon = <Baby size={16} />;

    if (type === 'bar') {
      return styles.bar;
    }

    return {
      bg: styles.bg,
      text: styles.text,
      border: styles.border,
      icon
    };
  };

  // 통계 데이터 계산
  const statsData = useMemo(() => {
    const currentYearStr = year.toString();
    const yearEvents = events.filter(e => e.startDate.startsWith(currentYearStr) || e.isYearly);

    const counts: Record<string, number> = {
      '가족 공통': 0, '아빠(석관중)': 0, '엄마(광운인지고)': 0, '아이들 (장월초)': 0
    };

    yearEvents.forEach(e => {
      if (counts[e.category] !== undefined) counts[e.category]++;
    });

    return Object.entries(counts).map(([name, count]) => ({
      name: name.split('(')[0],
      count,
      fill: categoryColors[name] === 'rose' ? '#f43f5e' :
        categoryColors[name] === 'teal' ? '#14b8a6' :
          categoryColors[name] === 'purple' ? '#a855f7' :
            categoryColors[name] === 'orange' ? '#f97316' :
              categoryColors[name] === 'blue' ? '#3b82f6' :
                categoryColors[name] === 'green' ? '#22c55e' :
                  categoryColors[name] === 'amber' ? '#f59e0b' :
                    categoryColors[name] === 'indigo' ? '#6366f1' : '#ec4899'
    }));
  }, [events, year, categoryColors]);

  // 선택된 날짜와 겹치는 이벤트 찾기
  const selectedDateEvents = sortedEvents.filter(e => selectedDate >= e.startDate && selectedDate <= e.endDate);

  // 현재 선택된 날짜의 공휴일 여부
  const selectedHolidayName = HOLIDAYS[selectedDate];

  return (
    <div className={`min-h-[100dvh] font-sans sm:p-6 p-0 flex justify-center transition-colors duration-300 print:p-0 print:bg-white ${isDarkMode ? 'bg-gray-900 text-gray-100' : 'bg-gray-100 text-gray-900'}`}>
      <div className={`w-full max-w-4xl sm:rounded-2xl shadow-xl overflow-hidden flex flex-col min-h-[100dvh] sm:min-h-0 sm:h-auto transition-colors duration-300 print:shadow-none print:h-auto print:max-w-none print:rounded-none ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>

        {/* 헤더 섹션 */}
        <header className={`p-4 sm:p-6 text-white shrink-0 flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-0 relative transition-colors duration-300 print:py-2 print:text-black print:bg-white print:border-b-0 ${isDarkMode ? 'bg-gray-900 border-b border-gray-700' : 'bg-gradient-to-r from-blue-600 to-indigo-600'}`}>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <CalendarIcon size={28} className="text-white opacity-90 hidden sm:block print:text-black print:block" />
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{year}년 {month + 1}월 가족 캘린더</h1>
              <p className="text-blue-100 text-xs sm:text-sm opacity-80 print:hidden hidden sm:block">소중한 우리 가족의 연간 계획표</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 print:hidden w-full sm:w-auto justify-between sm:justify-start">
            <div className="flex gap-1 sm:gap-2">
              <button onClick={() => window.print()} className="p-2 hover:bg-white/20 rounded-full transition-colors hidden sm:block" title="인쇄">
                <Printer size={20} />
              </button>
              <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 hover:bg-white/20 rounded-full transition-colors" title="다크 모드">
                {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              <button onClick={() => setIsStatsOpen(true)} className="p-2 hover:bg-white/20 rounded-full transition-colors" title="통계">
                <BarChart3 size={20} />
              </button>
              <button onClick={() => setIsSettingsOpen(true)} className="p-2 hover:bg-white/20 rounded-full transition-colors" title="설정">
                <Settings size={20} />
              </button>
              <button onClick={() => setIsSearchOpen(!isSearchOpen)} className="p-2 hover:bg-white/20 rounded-full transition-colors" title="검색">
                <Search size={20} />
              </button>
            </div>

            <div className="flex items-center gap-1 sm:gap-2">
              <button onClick={goToToday} className="hidden sm:flex items-center gap-1 bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg text-sm font-bold transition-colors">
                <CalendarDays size={16} /> 오늘
              </button>
              <div className="flex items-center gap-1 sm:gap-2 bg-white/10 p-1 sm:p-2 rounded-lg">
                <button onClick={prevMonth} className="p-1 hover:bg-white/20 rounded-md transition-colors">
                  <ChevronLeft size={24} />
                </button>
                <span className="text-lg sm:text-xl font-bold min-w-[100px] text-center">
                  {year}년 {month + 1}월
                </span>
                <button onClick={nextMonth} className="p-1 hover:bg-white/20 rounded-md transition-colors">
                  <ChevronRight size={24} />
                </button>
              </div>
            </div>
          </div>

          {/* 검색 창 오버레이 */}
          {isSearchOpen && (
            <div className={`absolute top-full left-0 right-0 shadow-lg border-b z-50 p-4 transition-colors duration-300 ${isDarkMode ? 'bg-gray-800 border-gray-700 text-gray-100' : 'bg-white border-gray-200 text-gray-800'}`}>
              <div className="flex items-center gap-2 mb-4">
                <Search size={20} className="text-gray-400" />
                <input
                  type="text"
                  placeholder="일정 검색..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`flex-1 outline-none text-lg bg-transparent ${isDarkMode ? 'text-white' : 'text-gray-900'}`}
                  autoFocus
                />
                <button onClick={() => setIsSearchOpen(false)} className={`p-1 rounded-full ${isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}>
                  <X size={20} />
                </button>
              </div>
              <div className="max-h-60 overflow-y-auto">
                {searchQuery && searchResults.length === 0 ? (
                  <p className="text-center text-gray-500 py-4">검색 결과가 없습니다.</p>
                ) : (
                  searchResults.map(evt => (
                    <div key={evt.dbId} className={`flex justify-between items-center p-2 rounded-lg cursor-pointer border-b last:border-0 ${isDarkMode ? 'hover:bg-gray-700 border-gray-700' : 'hover:bg-gray-50 border-gray-100'}`} onClick={() => {
                      setCurrentMonthView(new Date(evt.startDate));
                      setSelectedDate(evt.startDate);
                      setIsSearchOpen(false);
                      setSearchQuery('');
                    }}>
                      <div>
                        <span className={`text-xs font-bold mr-2 ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`}>{evt.category}</span>
                        <span className="font-medium">{evt.title}</span>
                      </div>
                      <span className="text-xs text-gray-500">{evt.startDate}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </header>

        {/* 필터 및 D-Day 섹션 */}
        <div className={`px-4 py-3 border-b flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shrink-0 transition-colors duration-300 print:hidden ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          {/* 필터 토글 */}
          <div className="flex flex-wrap gap-2">
            {['가족 공통', '아빠(석관중)', '엄마(광운인지고)', '아이들 (장월초)'].map(cat => {
              const isActive = filters.includes(cat);
              const style = getCategoryStyle(cat, 'full') as any;
              return (
                <button
                  key={cat}
                  onClick={() => {
                    if (isActive) {
                      setFilters(filters.filter(f => f !== cat));
                    } else {
                      setFilters([...filters, cat]);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all border
                    ${isActive ? `${style.bg} ${style.text} ${style.border} shadow-sm` : (isDarkMode ? 'bg-gray-700 text-gray-400 border-gray-600 hover:bg-gray-600' : 'bg-gray-50 text-gray-400 border-gray-200 hover:bg-gray-100')}
                  `}
                >
                  <div className={`w-2 h-2 rounded-full ${isActive ? (getCategoryStyle(cat, 'bar') as string).split(' ')[0] : 'bg-gray-300'}`}></div>
                  {cat.split('(')[0]}
                </button>
              );
            })}
          </div>

          {/* D-Day 표시 */}
          {upcomingEvent && (
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-bold shadow-sm border ${isDarkMode ? 'bg-indigo-900/30 text-indigo-300 border-indigo-800' : 'bg-indigo-50 text-indigo-700 border-indigo-100'}`}>
              <Clock size={16} className={isDarkMode ? 'text-indigo-400' : 'text-indigo-500'} />
              <span className="truncate max-w-[150px] sm:max-w-[200px]">{upcomingEvent.title}</span>
              <span className={`px-2 py-0.5 rounded-md text-xs ${isDarkMode ? 'bg-indigo-500 text-white' : 'bg-indigo-600 text-white'}`}>
                {upcomingEvent.dDay === 0 ? 'D-Day' : `D-${upcomingEvent.dDay}`}
              </span>
            </div>
          )}
        </div>

        {/* 달력 그리드 영역 */}
        <div className={`p-0 sm:p-4 shrink-0 transition-colors duration-300 print:p-0 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className={`grid grid-cols-7 border-b print:border-black ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            {['일', '월', '화', '수', '목', '금', '토'].map((day, idx) => (
              <div key={day} className={`text-center text-xs sm:text-sm font-bold py-2 print:text-black ${idx === 0 ? 'text-red-500' : idx === 6 ? 'text-blue-500' : 'text-gray-500'}`}>
                {day}
              </div>
            ))}
          </div>

          <div className={`grid grid-cols-7 gap-[1px] border-b print:border-black print:bg-black ${isDarkMode ? 'bg-gray-700 border-gray-700' : 'bg-gray-200 border-gray-200'}`}>
            {blanks.map((_, i) => (
              <div key={`blank-${i}`} className={`min-h-[60px] sm:min-h-[100px] print:min-h-[120px] print:bg-white ${isDarkMode ? 'bg-gray-800/50' : 'bg-gray-50'}`}></div>
            ))}

            {days.map(day => {
              const dateStr = formatDateStr(year, month, day);
              const dayEvents = sortedEvents.filter(e => dateStr >= e.startDate && dateStr <= e.endDate);
              const isSelected = selectedDate === dateStr;
              const isSunday = new Date(year, month, day).getDay() === 0;
              const isSaturday = new Date(year, month, day).getDay() === 6;
              const holidayName = HOLIDAYS[dateStr];
              const isRedDay = isSunday || holidayName;

              return (
                <div
                  key={day}
                  onClick={() => setSelectedDate(dateStr)}
                  className={`min-h-[60px] sm:min-h-[100px] print:min-h-[120px] flex flex-col py-1 cursor-pointer transition-all relative print:bg-white
                    ${isDarkMode ? 'bg-gray-800' : 'bg-white'}
                    ${isSelected ? (isDarkMode ? 'bg-indigo-900/40 ring-2 ring-inset ring-indigo-500 z-10 print:ring-0 print:bg-white' : 'bg-indigo-50/50 ring-2 ring-inset ring-indigo-500 z-10 print:ring-0 print:bg-white') : (isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-50')}
                  `}
                >
                  {/* 날짜 및 공휴일 이름 표시 */}
                  <div className={`px-1 sm:px-2 text-xs sm:text-sm font-semibold mb-1 flex justify-between items-center print:text-black
                    ${isRedDay ? 'text-red-500 print:text-red-500' : isSaturday ? 'text-blue-500 print:text-blue-500' : (isDarkMode ? 'text-gray-300' : 'text-gray-700')}
                  `}>
                    <div className="flex items-center gap-1">
                      <span className={`inline-flex items-center justify-center min-w-[1.5rem] h-6 rounded-full print:bg-transparent print:text-current print:font-bold
                        ${isSelected ? (isRedDay ? 'bg-red-500 text-white print:text-red-500' : 'bg-indigo-500 text-white print:text-black') : ''}
                      `}>
                        {day}
                      </span>
                      {/* 날씨 정보 및 아이콘 표시 */}
                      {weatherData[dateStr] && (
                        <div className="flex items-center gap-0.5" title={`${weatherData[dateStr].description}, ${weatherData[dateStr].temp}°C`}>
                          {getWeatherIcon(weatherData[dateStr].icon)}
                          <span className={`text-[9px] ${isDarkMode ? 'text-gray-400' : 'text-gray-500'} print:hidden`}>{weatherData[dateStr].temp}°</span>
                        </div>
                      )}
                    </div>
                    {holidayName && (
                      <span className="text-[9px] sm:text-[10px] text-red-500 truncate ml-1 font-bold">
                        {holidayName}
                      </span>
                    )}
                  </div>

                  {/* 일정 바 표시 */}
                  <div className="flex flex-col gap-[2px] w-full">
                    {dayEvents.map((evt, idx) => {
                      if (idx > 3) return null;

                      const isStart = evt.startDate === dateStr;
                      const isEnd = evt.endDate === dateStr;
                      const barColor = getCategoryStyle(evt.category, 'bar') as string;
                      const isFamilyCommon = evt.category === '가족 공통';

                      let barClasses = `h-2 sm:h-5 sm:text-[11px] px-1 sm:px-1.5 flex items-center overflow-hidden whitespace-nowrap ${barColor} print:bg-transparent print:text-black print:border print:border-gray-400 print:h-4 print:text-[10px] `;

                      if (isStart && isEnd) {
                        barClasses += 'rounded-md mx-1 sm:mx-1.5 print:rounded-none px-0.5 print:mx-0.5';
                      } else if (isStart) {
                        barClasses += 'rounded-l-md ml-1 sm:ml-1.5 border-r border-white/20 print:border-r-0 print:rounded-none print:ml-0.5';
                      } else if (isEnd) {
                        barClasses += 'rounded-r-md mr-1 sm:mr-1.5 border-l border-white/20 print:border-l-0 print:rounded-none print:mr-0.5';
                      } else {
                        barClasses += 'border-x border-white/20 print:border-x-0';
                      }

                      if (isFamilyCommon) {
                        barClasses += ' font-bold shadow-sm print:shadow-none print:font-bold';
                      }

                      const showTitle = isStart || isSunday;
                      const hasComments = evt.comments && evt.comments.length > 0;
                      const hasChecklists = evt.checklists && evt.checklists.length > 0;

                      return (
                        <div key={evt.dbId} className={barClasses} title={`${evt.title} (${evt.startDate} ~ ${evt.endDate})`}>
                          {showTitle && (
                            <span className="hidden sm:flex items-center gap-1 tracking-tight truncate leading-none pt-0.5 w-full print:flex">
                              {isFamilyCommon && <span className="print:hidden">⭐</span>}
                              <span className="truncate">{evt.title}</span>
                              {hasChecklists && <CheckSquare size={10} className="shrink-0 opacity-90 ml-0.5 print:hidden" />}
                              {hasComments && <MessageSquare size={10} className="shrink-0 opacity-90 ml-0.5 print:hidden" />}
                            </span>
                          )}
                        </div>
                      );
                    })}
                    {dayEvents.length > 4 && (
                      <div className={`text-[10px] text-center font-bold px-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>+ {dayEvents.length - 4}</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 선택된 날짜 상세 패널 (하단 고정) */}
        <div className={`flex-1 p-4 sm:p-6 flex flex-col gap-4 transition-colors duration-300 print:hidden ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
          <div className={`flex items-center justify-between border-b pb-2 ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <h2 className={`text-lg font-bold flex items-center gap-2 ${isDarkMode ? 'text-gray-100' : 'text-gray-800'}`}>
              <span className={`px-3 py-1 rounded-md text-sm ${isDarkMode ? 'bg-indigo-900/50 text-indigo-300' : 'bg-indigo-100 text-indigo-800'}`}>
                {formatDisplayDate(selectedDate)}
              </span>
              {selectedHolidayName && (
                <span className={`text-xs sm:text-sm font-bold px-2 py-1 rounded-md ${isDarkMode ? 'bg-red-900/30 text-red-400' : 'text-red-600 bg-red-100'}`}>
                  {selectedHolidayName}
                </span>
              )}
              선택일 일정
            </h2>
          </div>

          {/* 해당 날짜 일정 목록 */}
          <div className="space-y-3 flex-1 min-h-[100px]">
            {selectedDateEvents.length === 0 ? (
              <div className={`flex flex-col items-center justify-center h-full py-4 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                <Info size={28} className="mb-2 opacity-30" />
                <p className="text-sm">해당 날짜에 일정이 없습니다.</p>
              </div>
            ) : (
              selectedDateEvents.map(event => {
                const style = getCategoryStyle(event.category, 'full') as any;
                const isOneDay = event.startDate === event.endDate;

                return (
                  <div key={event.dbId} className={`flex flex-col p-3 rounded-lg border shadow-sm relative overflow-hidden ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'} ${style.border}`}>
                    <div className={`absolute left-0 top-0 bottom-0 w-1 ${(getCategoryStyle(event.category, 'bar') as string).split(' ')[0]}`}></div>

                    <div className="flex justify-between items-start pl-2">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-full ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'} ${style.text}`}>
                          {style.icon}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-sm ${style.bg} ${style.text}`}>
                              {event.category}
                            </span>
                            <span className={`text-xs font-medium tracking-tight ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                              {isOneDay ? formatDisplayDate(event.startDate) : `${formatDisplayDate(event.startDate)} ~ ${formatDisplayDate(event.endDate)}`}
                            </span>
                          </div>
                          <div className={`text-sm font-semibold ${isDarkMode ? 'text-gray-100' : 'text-gray-800'}`}>
                            {event.category === '가족 공통' && <span className="mr-1">⭐</span>}
                            {event.title}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => handleKakaoShare(event)}
                          className={`p-2 rounded-md transition-colors ${isDarkMode ? 'text-yellow-500 hover:text-yellow-400 hover:bg-yellow-900/20' : 'text-yellow-600 hover:text-yellow-700 hover:bg-yellow-50'}`}
                          title="카카오톡 공유"
                        >
                          <Share2 size={18} />
                        </button>
                        <button
                          onClick={() => handleDeleteEvent(event.dbId)}
                          className={`p-2 rounded-md transition-colors ${isDarkMode ? 'text-gray-500 hover:text-red-400 hover:bg-red-900/20' : 'text-gray-300 hover:text-red-500 hover:bg-red-50'}`}
                          title="삭제"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>

                    {/* 체크리스트 영역 */}
                    <div className={`mt-2 pl-12 pr-2 pt-2 border-t ${isDarkMode ? 'border-gray-700' : 'border-gray-100'}`}>
                      {event.checklists && event.checklists.length > 0 && (
                        <div className="space-y-1 mb-2">
                          {event.checklists.map((item: any) => (
                            <div key={item.id} className={`flex items-center gap-2 text-sm p-1.5 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700/50 group`}>
                              <button
                                onClick={() => handleToggleChecklist(event.dbId, item.id)}
                                className={`shrink-0 ${item.isDone ? 'text-green-500' : (isDarkMode ? 'text-gray-500' : 'text-gray-400')} hover:text-green-600 transition-colors`}
                              >
                                {item.isDone ? <CheckSquare size={16} /> : <Square size={16} />}
                              </button>
                              <span className={`flex-1 ${item.isDone ? 'line-through opacity-50' : ''} ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                {item.text}
                              </span>
                              <button
                                onClick={() => handleDeleteChecklist(event.dbId, item.id)}
                                className={`shrink-0 text-red-400 opacity-0 group-hover:opacity-100 transition-opacity p-1`}
                                title="삭제"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="flex gap-2 mb-2">
                        <input
                          type="text"
                          placeholder="준비물 추가..."
                          value={checklistInputs[event.dbId] || ''}
                          onChange={(e) => setChecklistInputs(prev => ({ ...prev, [event.dbId]: e.target.value }))}
                          onKeyDown={(e) => e.key === 'Enter' && handleAddChecklist(event.dbId)}
                          className={`flex-1 text-xs px-2 py-1.5 rounded-md border focus:outline-none focus:ring-1 focus:ring-green-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-200 text-gray-800'}`}
                        />
                        <button
                          onClick={() => handleAddChecklist(event.dbId)}
                          className={`text-xs px-3 py-1.5 rounded-md font-medium transition-colors ${isDarkMode ? 'bg-green-600 hover:bg-green-500 text-white' : 'bg-green-50 hover:bg-green-100 text-green-600'}`}
                        >
                          추가
                        </button>
                      </div>

                      {/* 댓글 영역 */}
                      {event.comments && event.comments.length > 0 && (
                        <div className="space-y-2 mb-2 border-t pt-2 dark:border-gray-700">
                          {event.comments.map((comment: any, i: number) => (
                            <div key={i} className={`text-xs p-2 rounded-md ${isDarkMode ? 'bg-gray-700/50 text-gray-300' : 'bg-gray-50 text-gray-600'}`}>
                              <MessageSquare size={12} className="inline mr-1 opacity-50" />
                              {comment.text}
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="댓글 달기..."
                          value={commentInputs[event.dbId] || ''}
                          onChange={(e) => setCommentInputs(prev => ({ ...prev, [event.dbId]: e.target.value }))}
                          onKeyDown={(e) => e.key === 'Enter' && handleAddComment(event.dbId)}
                          className={`flex-1 text-xs px-2 py-1.5 rounded-md border focus:outline-none focus:ring-1 focus:ring-indigo-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-200 text-gray-800'}`}
                        />
                        <button
                          onClick={() => handleAddComment(event.dbId)}
                          className={`text-xs px-3 py-1.5 rounded-md font-medium transition-colors ${isDarkMode ? 'bg-indigo-600 hover:bg-indigo-500 text-white' : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-600'}`}
                        >
                          등록
                        </button>
                      </div>
                    </div>

                  </div>
                )
              })
            )}
          </div>

          {/* 새 일정 추가 폼 (기간 지원) */}
          <form onSubmit={handleAddEvent} className={`p-3 sm:p-4 rounded-xl border shadow-sm mt-auto shrink-0 relative transition-colors duration-300 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
            <h3 className={`text-xs font-bold mb-2 uppercase tracking-wider flex items-center gap-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              <Plus size={14} /> 새 일정 추가
            </h3>

            {errorMessage && (
              <div className={`absolute top-3 right-4 text-[11px] font-bold px-2 py-1 rounded ${isDarkMode ? 'text-red-400 bg-red-900/30' : 'text-red-500 bg-red-50'}`}>
                ⚠️ {errorMessage}
              </div>
            )}

            <div className="flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className={`flex items-center border rounded-lg px-2 flex-1 ${isDarkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-300'}`}>
                  <span className={`text-xs font-bold mr-1 w-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>시작</span>
                  <input
                    type="date"
                    required
                    value={newStartDate}
                    onChange={(e) => setNewStartDate(e.target.value)}
                    className={`flex-1 px-1 py-2 bg-transparent text-sm focus:outline-none ${isDarkMode ? 'text-white' : 'text-gray-900'}`}
                  />
                </div>
                <div className={`flex items-center border rounded-lg px-2 flex-1 ${isDarkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-300'}`}>
                  <span className={`text-xs font-bold mr-1 w-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>종료</span>
                  <input
                    type="date"
                    required
                    value={newEndDate}
                    onChange={(e) => setNewEndDate(e.target.value)}
                    className={`flex-1 px-1 py-2 bg-transparent text-sm focus:outline-none ${isDarkMode ? 'text-white' : 'text-gray-900'}`}
                  />
                </div>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className={`w-full sm:w-36 px-3 py-2 border rounded-lg text-sm focus:outline-none ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                >
                  <option value="가족 공통">가족 공통</option>
                  <option value="아이들 (장월초)">아이들 (장월초)</option>
                  <option value="아빠(석관중)">아빠(석관중)</option>
                  <option value="엄마(광운인지고)">엄마(광운인지고)</option>
                </select>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="일정 내용을 입력하세요"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className={`flex-1 px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900'}`}
                />
                <label className={`flex items-center gap-1 text-xs font-bold cursor-pointer px-2 rounded-lg border transition-colors ${isDarkMode ? 'text-gray-300 bg-gray-700 border-gray-600 hover:bg-gray-600' : 'text-gray-600 bg-gray-50 border-gray-200 hover:bg-gray-100'}`}>
                  <input
                    type="checkbox"
                    checked={isYearly}
                    onChange={(e) => setIsYearly(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  매년 반복
                </label>
                <button
                  type="submit"
                  disabled={!user}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-500 text-white px-5 py-2 rounded-lg font-bold text-sm transition-colors flex items-center gap-1 shrink-0 shadow-sm"
                >
                  저장
                </button>
              </div>
            </div>
          </form>

        </div>

      </div>

      {/* 통계 모달 */}
      {isStatsOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className={`w-full max-w-lg rounded-2xl shadow-2xl p-6 ${isDarkMode ? 'bg-gray-800 text-white' : 'bg-white text-gray-900'}`}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <BarChart3 className="text-indigo-500" /> {year}년 가족 일정 통계
              </h2>
              <button onClick={() => setIsStatsOpen(false)} className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full">
                <X size={24} />
              </button>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statsData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                  <XAxis dataKey="name" stroke={isDarkMode ? '#9ca3af' : '#4b5563'} fontSize={12} />
                  <YAxis stroke={isDarkMode ? '#9ca3af' : '#4b5563'} fontSize={12} allowDecimals={false} />
                  <Tooltip
                    cursor={{ fill: isDarkMode ? '#374151' : '#f3f4f6' }}
                    contentStyle={{ backgroundColor: isDarkMode ? '#1f2937' : '#fff', border: 'none', borderRadius: '8px', color: isDarkMode ? '#fff' : '#000' }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {statsData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4">
              {statsData.map(stat => (
                <div key={stat.name} className={`p-3 rounded-lg border ${isDarkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
                  <div className="text-xs text-gray-500 dark:text-gray-400 font-bold">{stat.name}</div>
                  <div className="text-2xl font-black mt-1" style={{ color: stat.fill }}>{stat.count}건</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 색상 설정 모달 */}
      {isSettingsOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className={`w-full max-w-md rounded-2xl shadow-2xl p-6 ${isDarkMode ? 'bg-gray-800 text-white' : 'bg-white text-gray-900'}`}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Palette className="text-indigo-500" /> 카테고리 색상 설정
              </h2>
              <button onClick={() => setIsSettingsOpen(false)} className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full">
                <X size={24} />
              </button>
            </div>

            <div className="space-y-6">
              {Object.keys(categoryColors).map(category => (
                <div key={category}>
                  <div className="text-sm font-bold mb-2 flex items-center gap-2">
                    {category === '가족 공통' ? <Users size={16} /> : category.includes('아빠') ? <User size={16} /> : category.includes('엄마') ? <UserCircle size={16} /> : <Baby size={16} />}
                    {category}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {colorOptions.map(color => (
                      <button
                        key={color}
                        onClick={() => setCategoryColors(prev => ({ ...prev, [category]: color }))}
                        className={`w-8 h-8 rounded-full ${COLOR_STYLES[color].button} transition-transform ${categoryColors[category] === color ? 'ring-2 ring-offset-2 ring-gray-400 scale-110' : 'hover:scale-110'}`}
                        title={color}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => setIsSettingsOpen(false)}
              className="w-full mt-8 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-bold transition-colors"
            >
              완료
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
