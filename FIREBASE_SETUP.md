# namu Firebase 연동 가이드

이메일/비밀번호 로그인만 사용합니다. (Apple·Google 로그인 없음)  
Firebase **Spark(무료)** 요금제로 충분합니다.

---

## 1단계: Firebase 프로젝트 확인

1. [Firebase 콘솔](https://console.firebase.google.com/) 접속
2. 이미 만든 namu 프로젝트 선택

---

## 2단계: 웹 앱 등록 & 설정값 복사

1. ⚙️ **프로젝트 설정** → **일반** 탭
2. **내 앱** → **웹** `</>` 아이콘 클릭 (없으면 **앱 추가**)
3. 앱 닉네임: `namu` → **앱 등록**
4. 표시되는 `firebaseConfig` 객체 값을 복사

5. 프로젝트 폴더에서:

```bash
cp firebase-config.example.js firebase-config.js
```

6. `firebase-config.js`를 열고 값을 붙여넣기:

```javascript
window.NAMU_FIREBASE_CONFIG = {
  apiKey: '여기에_붙여넣기',
  authDomain: '프로젝트ID.firebaseapp.com',
  projectId: '프로젝트ID',
  storageBucket: '프로젝트ID.appspot.com',
  messagingSenderId: '숫자',
  appId: '1:숫자:web:문자'
};
```

---

## 3단계: Authentication (이메일 로그인)

1. 왼쪽 메뉴 **Build → Authentication**
2. **시작하기** (처음이면)
3. **Sign-in method** 탭
4. **이메일/비밀번호** → **사용 설정** → 저장

> Apple, Google 등 다른 제공업체는 **켜지 않아도** 됩니다.

---

## 4단계: Firestore Database

1. **Build → Firestore Database**
2. **데이터베이스 만들기**
3. **프로덕션 모드**로 시작 (아래 5단계에서 규칙 적용)
4. 리전: `asia-northeast3 (Seoul)` 권장 → **사용 설정**

---

## 5단계: 보안 규칙 (Security Rules)

Firestore → **규칙** 탭 → 아래 내용으로 **교체** → **게시**

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;

      match /records/{recordId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}
```

→ 로그인한 본인 데이터만 읽고 쓸 수 있습니다.

---

## 6단계: 로컬에서 실행

정적 파일이라 간단한 서버로 열어야 Firebase가 동작합니다.

```bash
cd /Users/imageradio/Desktop/namu
python3 -m http.server 8080
```

브라우저에서 **http://localhost:8080/login.html** 접속

> `file://`로 HTML을 직접 열면 Firebase가 막힐 수 있어요.

---

## 7단계: 동작 확인

1. **회원가입** (`signup.html`) — 닉네임, 이메일, 비밀번호(6자 이상)
2. 가입 후 **home.html**으로 이동
3. 기록 작성 → Firebase 콘솔 **Firestore**에서 `users/{uid}/records` 확인
4. **로그아웃** → 다시 **로그인**

---

## 데이터 구조

```
users/{사용자UID}
  ├── profile: { name, bio, avatar }
  ├── treeSettings: { "2026-4": { shape, starColor }, ... }
  └── records/{기록ID}
        ├── title, body, emotion, photos
        ├── createdAt, starNormX, starNormY, ...
```

---

## 기존 localStorage 데이터

처음 로그인할 때 **클라우드가 비어 있고** 브라우저에 예전 기록이 있으면  
자동으로 Firebase에 올립니다 (한 번만).

---

## 문제 해결

| 증상 | 확인 |
|------|------|
| "Firebase 설정이 필요해요" | `firebase-config.js`에 `YOUR_API_KEY`가 그대로인지 확인 |
| 로그인 실패 | Authentication에서 이메일/비밀번호가 **사용 설정**인지 |
| 데이터 저장 안 됨 | Firestore 규칙 게시 여부, 브라우저 콘솔(F12) 에러 |
| CORS / auth 오류 | `http://localhost`로 접속했는지 (`file://` X) |

---

## 무료 한도 (Spark)

- Authentication: 월 약 50,000 MAU
- Firestore: 읽기/쓰기 일일 할당량 (개인 일기 앱은 여유)

자세한 한도: [Firebase 요금](https://firebase.google.com/pricing)
