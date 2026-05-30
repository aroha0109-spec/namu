var NamuFirebase = {
  auth: null,
  db: null,

  configured: function() {
    var c = window.NAMU_FIREBASE_CONFIG;
    return !!(c && c.apiKey && c.apiKey !== 'YOUR_API_KEY' && c.projectId && c.projectId !== 'YOUR_PROJECT_ID');
  },

  initApp: function() {
    if (!this.configured()) return false;
    if (!firebase.apps.length) {
      firebase.initializeApp(window.NAMU_FIREBASE_CONFIG);
    }
    this.auth = firebase.auth();
    this.db = firebase.firestore();
    return true;
  },

  userRef: function() {
    return this.db.collection('users').doc(this.auth.currentUser.uid);
  },

  authErrorMessage: function(code) {
    var map = {
      'auth/email-already-in-use': '이미 사용 중인 이메일이에요.',
      'auth/invalid-email': '이메일 형식을 확인해 주세요.',
      'auth/weak-password': '비밀번호는 6자 이상으로 설정해 주세요.',
      'auth/user-not-found': '가입되지 않은 이메일이에요.',
      'auth/wrong-password': '비밀번호가 맞지 않아요.',
      'auth/invalid-credential': '이메일 또는 비밀번호를 확인해 주세요.',
      'auth/too-many-requests': '잠시 후 다시 시도해 주세요.',
      'auth/operation-not-allowed': 'Firebase 콘솔에서 이메일/비밀번호 로그인을 켜 주세요.',
      'auth/configuration-not-found': 'Firebase 콘솔에서 Authentication을 먼저 설정해 주세요. (Build → Authentication → 시작하기 → 이메일/비밀번호 사용 설정)',
      'auth/popup-closed-by-user': '구글 로그인 창이 닫혔어요.',
      'auth/popup-blocked': '팝업이 차단됐어요. 브라우저에서 팝업을 허용해 주세요.',
      'auth/cancelled-popup-request': '잠시 후 다시 시도해 주세요.',
      'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'firebase-config.js의 apiKey가 틀렸어요. 콘솔에서 다시 복사해 주세요.',
      'permission-denied': 'Firestore 규칙을 확인해 주세요. (FIREBASE_SETUP.md 5단계)'
    };
    return map[code] || '오류가 발생했어요. (' + (code || 'unknown') + ')';
  },

  signUp: function(email, password, nickname) {
    var self = this;
    return this.auth.createUserWithEmailAndPassword(email, password).then(function(cred) {
      var profile = {
        name: nickname || '나무',
        bio: '나를 한줄로 정의 한다면?',
        avatar: null
      };
      return self.userRef().set({
        profile: profile,
        treeSettings: {}
      }).then(function() {
        return cred.user;
      });
    });
  },

  signIn: function(email, password) {
    return this.auth.signInWithEmailAndPassword(email, password);
  },

  signInWithGoogle: function() {
    var self = this;
    var provider = new firebase.auth.GoogleAuthProvider();
    return this.auth.signInWithPopup(provider).then(function(cred) {
      return self.ensureUserDoc(cred.user);
    });
  },

  ensureUserDoc: function(user) {
    var self = this;
    return this.userRef().get().then(function(doc) {
      if (doc.exists) return user;
      var profile = {
        name: user.displayName || '나무',
        bio: '나를 한줄로 정의 한다면?',
        avatar: user.photoURL || null
      };
      return self.userRef().set({
        profile: profile,
        treeSettings: {}
      }).then(function() {
        return user;
      });
    });
  },

  afterAuthSuccess: function() {
    var self = this;
    return self.loadUserData()
      .then(function(data) { return self.migrateLocalDataIfNeeded(data); })
      .then(function(data) {
        Namu.setCloudData(data);
        return data;
      });
  },

  signOut: function() {
    return this.auth.signOut();
  },

  loadUserData: function() {
    var self = this;
    return this.userRef().get().then(function(userDoc) {
      var profile = {
        name: '나무',
        bio: '나를 한줄로 정의 한다면?',
        avatar: null
      };
      var tree = {};
      if (userDoc.exists) {
        var data = userDoc.data();
        if (data.profile) profile = data.profile;
        if (data.treeSettings) tree = data.treeSettings;
      }
      return self.userRef().collection('records').orderBy('createdAt', 'desc').get().then(function(snap) {
        var records = [];
        snap.forEach(function(doc) {
          records.push(Object.assign({ id: doc.id }, doc.data()));
        });
        return { profile: profile, tree: tree, records: records };
      });
    });
  },

  migrateLocalDataIfNeeded: function(cloudData) {
    var self = this;
    var tasks = [];
    var localRecords = [];
    var localProfile = null;
    var localTree = {};

    try {
      localRecords = JSON.parse(localStorage.getItem(Namu.RECORDS_KEY) || '[]');
      localProfile = JSON.parse(localStorage.getItem(Namu.PROFILE_KEY));
      localTree = JSON.parse(localStorage.getItem(Namu.TREE_KEY) || '{}');
    } catch (e) {}

    if (cloudData.records.length === 0 && localRecords.length > 0) {
      cloudData.records = localRecords;
      localRecords.forEach(function(r) {
        tasks.push(self.userRef().collection('records').doc(r.id).set(r));
      });
    }

    if (localProfile && (!cloudData.profile.name || cloudData.profile.name === '나무')) {
      cloudData.profile = Object.assign({}, cloudData.profile, localProfile);
      tasks.push(self.persistProfile(cloudData.profile));
    }

    if (Object.keys(localTree).length > 0 && Object.keys(cloudData.tree).length === 0) {
      cloudData.tree = localTree;
      tasks.push(self.persistTree(cloudData.tree));
    }

    if (tasks.length === 0) return Promise.resolve(cloudData);
    return Promise.all(tasks).then(function() {
      return cloudData;
    });
  },

  persistProfile: function(profile) {
    return this.userRef().set({ profile: profile }, { merge: true });
  },

  persistTree: function(tree) {
    return this.userRef().set({ treeSettings: tree }, { merge: true });
  },

  saveRecord: function(record) {
    return this.userRef().collection('records').doc(record.id).set(record);
  },

  deleteRecordDoc: function(id) {
    return this.userRef().collection('records').doc(id).delete();
  }
};

Namu.setCloudData = function(data) {
  this._cloud.enabled = true;
  this._cloud.records = (data.records || []).slice();
  this._cloud.profile = Object.assign({
    name: '나무',
    bio: '나를 한줄로 정의 한다면?',
    avatar: null
  }, data.profile || {});
  this._cloud.tree = Object.assign({}, data.tree || {});
};

Namu.bootstrap = function(options) {
  options = options || {};
  var requireAuth = !!options.requireAuth;

  return new Promise(function(resolve) {
    if (!NamuFirebase.initApp()) {
      if (requireAuth) {
        alert('Firebase 설정이 필요해요.\nfirebase-config.js 파일에 프로젝트 정보를 넣어 주세요.\n(FIREBASE_SETUP.md 참고)');
      }
      resolve({ mode: 'local' });
      return;
    }

    var done = false;
    firebase.auth().onAuthStateChanged(function(user) {
      if (done) return;

      if (!user) {
        if (requireAuth) {
          done = true;
          window.location.href = 'login.html';
          return;
        }
        done = true;
        resolve({ mode: 'guest' });
        return;
      }

      NamuFirebase.loadUserData()
        .then(function(data) {
          return NamuFirebase.migrateLocalDataIfNeeded(data);
        })
        .then(function(data) {
          if (done) return;
          done = true;
          Namu.setCloudData(data);
          resolve({ mode: 'cloud', user: user });
        })
        .catch(function() {
          if (done) return;
          done = true;
          alert('데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
          resolve({ mode: 'local' });
        });
    });
  });
};
