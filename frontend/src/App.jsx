import React, { useState, useEffect, useMemo } from 'react';
import './App.css';
import SockJS from 'sockjs-client';
import { Client } from '@stomp/stompjs';

function parseAnswers(raw) {
  if (!raw) return [];
  return Array.from(
      new Set(
          String(raw)
              .split(/[,;\s]+/)
              .map((s) => s.trim().toUpperCase())
              .filter((s) => ['A', 'B', 'C', 'D'].includes(s))
      )
  ).sort();
}

function normalizeTestTopic(rawDomain) {
  if (!rawDomain) return 'Geografie Generala';
  const clean = String(rawDomain)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();

  if (clean.includes('romania')) return 'Geografia Romaniei';
  if (clean.includes('europa')) return 'Europa';
  if (clean.includes('asia')) return 'Asia';
  if (clean.includes('hidrolog') || clean.includes('clima')) return 'Hidrologie si Clima';
  if (clean.includes('cartograf') || clean.includes('relief')) return 'Cartografie si Relief';
  if (clean.includes('mondial') || clean === 'geografie') return 'Geografie Mondiala';

  return String(rawDomain).trim();
}

function formatDuration(totalSec) {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function isAnswerExact(userSelection, correctRaw) {
  const userChoice = [...(userSelection || [])].sort();
  const correctList = parseAnswers(correctRaw);
  if (userChoice.length === 0 || correctList.length === 0) return false;
  return (
      userChoice.length === correctList.length &&
      userChoice.every((val, idx) => val === correctList[idx])
  );
}

const TOPIC_THEMES = {
  TOATE: {
    icon: '🧭',
    label: 'Toate testele',
    note: 'Toate domeniile la un loc',
    activeBg: '#0284c7',
    lightBg: '#f8fafc',
    border: '#e2e8f0'
  },
  'Geografia Romaniei': {
    icon: '🏔️',
    label: 'Geografia Romaniei',
    note: 'Munti, ape si orase',
    activeBg: '#0284c7',
    lightBg: '#f8fafc',
    border: '#e2e8f0'
  },
  Europa: {
    icon: '🏰',
    label: 'Europa',
    note: 'Capitale si fluvii',
    activeBg: '#0369a1',
    lightBg: '#f8fafc',
    border: '#e2e8f0'
  },
  Asia: {
    icon: '🏯',
    label: 'Asia',
    note: 'Recorduri asiatice',
    activeBg: '#0284c7',
    lightBg: '#f8fafc',
    border: '#e2e8f0'
  },
  'Geografie Mondiala': {
    icon: '🌍',
    label: 'Geografie Mondiala',
    note: 'Continente si oceane',
    activeBg: '#0369a1',
    lightBg: '#f8fafc',
    border: '#e2e8f0'
  },
  'Hidrologie si Clima': {
    icon: '🌊',
    label: 'Hidrologie si Clima',
    note: 'Lacuri si vanturi',
    activeBg: '#0284c7',
    lightBg: '#f8fafc',
    border: '#e2e8f0'
  },
  'Cartografie si Relief': {
    icon: '🗺️',
    label: 'Cartografie si Relief',
    note: 'Harti si forme de relief',
    activeBg: '#0369a1',
    lightBg: '#f8fafc',
    border: '#e2e8f0'
  }
};

function getTopicTheme(name) {
  return (
      TOPIC_THEMES[name] || {
        icon: '🌐',
        label: name,
        note: 'Test tematic de geografie',
        activeBg: '#0284c7',
        lightBg: '#f8fafc',
        border: '#e2e8f0'
      }
  );
}

const cardStyle = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '18px',
  padding: '24px',
  boxShadow: '0 12px 30px -12px rgba(15, 23, 42, 0.08)',
  marginBottom: '20px'
};

function App() {
  const [testStarted, setTestStarted] = useState(false);
  const [quizzes, setQuizzes] = useState([]);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [feedback, setFeedback] = useState({});

  const [teacherSection, setTeacherSection] = useState('CATALOG');

  const [activeTest, setActiveTest] = useState('TOATE');
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('TOATE');

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [testSummary, setTestSummary] = useState(null);
  const [isSubmittingTest, setIsSubmittingTest] = useState(false);

  const [attempts, setAttempts] = useState([]);

  const [token, setToken] = useState(localStorage.getItem('jwtToken') || '');
  const [role, setRole] = useState(localStorage.getItem('userRole') || '');
  const [username, setUsername] = useState(localStorage.getItem('username') || '');
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [authError, setAuthError] = useState('');

  const [intrebare, setIntrebare] = useState('');
  const [optiuneA, setOptiuneA] = useState('');
  const [optiuneB, setOptiuneB] = useState('');
  const [optiuneC, setOptiuneC] = useState('');
  const [optiuneD, setOptiuneD] = useState('');
  const [raspunsCorect, setRaspunsCorect] = useState('');
  const [domeniu, setDomeniu] = useState('Geografia Romaniei');

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    intrebare: '',
    optiuneA: '',
    optiuneB: '',
    optiuneC: '',
    optiuneD: '',
    raspunsCorect: '',
    domeniu: 'Geografia Romaniei'
  });

  const BASE_URL = 'http://localhost:8080';
  const API_URL = `${BASE_URL}/api/quizzes`;
  const ATTEMPTS_URL = `${BASE_URL}/api/attempts`;
  const isAuthenticated = Boolean(token);
  const isTeacher = isAuthenticated && role === 'ADMIN';
  const isSubmitted = Boolean(testSummary);

  const fetchQuizzes = async (activeToken = token) => {
    if (!activeToken) {
      setQuizzes([]);
      return;
    }

    try {
      const response = await fetch(API_URL, {
        headers: { Authorization: `Bearer ${activeToken}` }
      });
      if (!response.ok) {
        setQuizzes([]);
        return;
      }
      const data = await response.json();
      setQuizzes(data);
    } catch (error) {
      console.error('Eroare la preluarea intrebarilor:', error);
    }
  };

  const fetchAttempts = async (activeToken = token, activeRole = role) => {
    if (!activeToken) {
      setAttempts([]);
      return;
    }
    try {
      const url = activeRole === 'ADMIN' ? ATTEMPTS_URL : `${ATTEMPTS_URL}/me`;
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${activeToken}` }
      });
      if (response.ok) {
        const data = await response.json();
        setAttempts(data);
      }
    } catch (error) {
      console.error('Eroare la preluarea rezultatelor:', error);
    }
  };

  useEffect(() => {
    if (token) {
      fetchQuizzes(token);
      fetchAttempts(token, role);
    } else {
      setQuizzes([]);
      setAttempts([]);
    }
  }, [token, role]);

  useEffect(() => {
    if (!token) return;

    const socket = new SockJS(`${BASE_URL}/ws-quizzes`);
    const stompClient = new Client({
      webSocketFactory: () => socket,
      reconnectDelay: 5000,
      onConnect: () => {
        stompClient.subscribe('/topic/quizzes', () => {
          fetchQuizzes(token);
        });
      }
    });

    stompClient.activate();
    return () => {
      stompClient.deactivate();
    };
  }, [token]);

  useEffect(() => {
    if (!isAuthenticated || isTeacher || !testStarted || isSubmitted) return;

    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isAuthenticated, isTeacher, testStarted, isSubmitted]);

  const availableTests = useMemo(() => {
    const preferredOrder = [
      'Geografia Romaniei',
      'Europa',
      'Asia',
      'Geografie Mondiala',
      'Hidrologie si Clima',
      'Cartografie si Relief'
    ];
    const fromDb = Array.from(new Set(quizzes.map((q) => normalizeTestTopic(q.domeniu)).filter(Boolean)));
    const ordered = [
      ...preferredOrder.filter((t) => fromDb.includes(t)),
      ...fromDb.filter((t) => !preferredOrder.includes(t))
    ];
    return ['TOATE', ...ordered];
  }, [quizzes]);

  const filteredQuizzes = useMemo(() => {
    return quizzes.filter((q) => {
      const normalized = normalizeTestTopic(q.domeniu);
      const matchesTest = activeTest === 'TOATE' || normalized === activeTest;
      const correctCount = parseAnswers(q.raspunsCorect).length;
      const isMulti = correctCount > 1;

      const matchesType =
          typeFilter === 'TOATE' ||
          (typeFilter === 'MULTIPLU' && isMulti) ||
          (typeFilter === 'UNIC' && !isMulti);

      const term = searchTerm.trim().toLowerCase();
      const matchesSearch =
          !term ||
          (q.intrebare && q.intrebare.toLowerCase().includes(term)) ||
          (q.domeniu && q.domeniu.toLowerCase().includes(term)) ||
          normalized.toLowerCase().includes(term) ||
          [q.optiuneA, q.optiuneB, q.optiuneC, q.optiuneD]
              .filter(Boolean)
              .some((opt) => opt.toLowerCase().includes(term));

      return matchesTest && matchesType && matchesSearch;
    });
  }, [quizzes, activeTest, typeFilter, searchTerm]);

  const answeredCount = useMemo(() => {
    return filteredQuizzes.filter((q) => (selectedAnswers[q.id] || []).length > 0).length;
  }, [filteredQuizzes, selectedAnswers]);

  const progressPercent = filteredQuizzes.length
      ? Math.round((answeredCount / filteredQuizzes.length) * 100)
      : 0;

  const handleSelectTest = (testName) => {
    setActiveTest(testName);
    setTestStarted(false);
    setSelectedAnswers({});
    setFeedback({});
    setTestSummary(null);
    setElapsedSeconds(0);
  };

  const handleStartTest = () => {
    setSelectedAnswers({});
    setFeedback({});
    setTestSummary(null);
    setElapsedSeconds(0);
    setTestStarted(true);
  };

  const handleBackToTests = () => {
    setTestStarted(false);
    setTestSummary(null);
    setElapsedSeconds(0);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUser, password: loginPass })
      });

      if (!res.ok) {
        setAuthError('Utilizator sau parola gresita.');
        return;
      }

      const data = await res.json();
      localStorage.setItem('jwtToken', data.token);
      localStorage.setItem('userRole', data.role);
      localStorage.setItem('username', data.username);

      setToken(data.token);
      setRole(data.role);
      setUsername(data.username);
      setLoginUser('');
      setLoginPass('');
      setTestStarted(false);
      setTeacherSection('CATALOG');
      setElapsedSeconds(0);
      setTestSummary(null);
    } catch (err) {
      setAuthError('Eroare de conexiune la server.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('jwtToken');
    localStorage.removeItem('userRole');
    localStorage.removeItem('username');
    setToken('');
    setRole('');
    setUsername('');
    setQuizzes([]);
    setAttempts([]);
    setSelectedAnswers({});
    setFeedback({});
    setTestStarted(false);
    setTeacherSection('CATALOG');
    setTestSummary(null);
    setElapsedSeconds(0);
    setEditingId(null);
  };

  const handleSelectSingle = (quizId, option) => {
    if (isSubmitted) return;
    setSelectedAnswers((prev) => ({ ...prev, [quizId]: [option] }));
  };

  const handleToggleMulti = (quizId, option) => {
    if (isSubmitted) return;
    setSelectedAnswers((prev) => {
      const current = prev[quizId] || [];
      const exists = current.includes(option);
      const updated = exists ? current.filter((item) => item !== option) : [...current, option];
      return { ...prev, [quizId]: updated.sort() };
    });
  };

  const handleFinishTest = async () => {
    if (filteredQuizzes.length === 0 || isSubmitted) return;
    setIsSubmittingTest(true);

    let score = 0;
    const nextFeedback = {};

    filteredQuizzes.forEach((q) => {
      const correctList = parseAnswers(q.raspunsCorect);
      const userChoice = [...(selectedAnswers[q.id] || [])].sort();
      const exact = isAnswerExact(userChoice, q.raspunsCorect);

      if (exact) {
        score += 1;
        nextFeedback[q.id] = {
          text: `Corect (${userChoice.join(', ')})`,
          isCorrect: true
        };
      } else {
        const chosenLabel = userChoice.length > 0 ? userChoice.join(', ') : 'nimic';
        nextFeedback[q.id] = {
          text: `Gresit · Ales: ${chosenLabel} · Corect: ${correctList.join(', ')}`,
          isCorrect: false
        };
      }
    });

    setFeedback(nextFeedback);
    const total = filteredQuizzes.length;
    const percentage = Math.round((score * 10000) / total) / 100;

    setTestSummary({
      score,
      total,
      percentage,
      durationSeconds: elapsedSeconds
    });

    try {
      await fetch(ATTEMPTS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          score,
          totalQuestions: total,
          durationSeconds: elapsedSeconds
        })
      });
      await fetchAttempts(token, role);
    } catch (err) {
      console.error('Eroare la salvarea rezultatului:', err);
    } finally {
      setIsSubmittingTest(false);
    }
  };

  const handleRestartTest = () => {
    setSelectedAnswers({});
    setFeedback({});
    setTestSummary(null);
    setElapsedSeconds(0);
    setTestStarted(true);
  };

  const handleAddQuiz = async (e) => {
    e.preventDefault();
    if (!isTeacher) {
      alert('Doar profesorul autentificat poate adauga intrebari!');
      return;
    }
    const parsedCorrect = parseAnswers(raspunsCorect);
    if (!intrebare || !optiuneA || parsedCorrect.length === 0) {
      alert('Completeaza intrebarea, varianta A si cel putin un raspuns corect (ex: B sau A, C)!');
      return;
    }

    const newQuiz = {
      intrebare,
      optiuneA,
      optiuneB,
      optiuneC,
      optiuneD,
      raspunsCorect: parsedCorrect.join(', '),
      domeniu
    };

    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(newQuiz)
    });

    if (!res.ok) {
      alert('Nu s-a putut salva intrebarea.');
      return;
    }

    setIntrebare('');
    setOptiuneA('');
    setOptiuneB('');
    setOptiuneC('');
    setOptiuneD('');
    setRaspunsCorect('');
    fetchQuizzes(token);
  };

  const startEdit = (q) => {
    setEditingId(q.id);
    setEditForm({
      intrebare: q.intrebare || '',
      optiuneA: q.optiuneA || '',
      optiuneB: q.optiuneB || '',
      optiuneC: q.optiuneC || '',
      optiuneD: q.optiuneD || '',
      raspunsCorect: q.raspunsCorect || '',
      domeniu: q.domeniu || 'Geografia Romaniei'
    });
  };

  const handleSaveEdit = async (id) => {
    if (!isTeacher) return;
    const parsedCorrect = parseAnswers(editForm.raspunsCorect);
    if (parsedCorrect.length === 0) {
      alert('Introdu cel putin un raspuns corect valid (A, B, C, D).');
      return;
    }

    const res = await fetch(`${API_URL}/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        ...editForm,
        raspunsCorect: parsedCorrect.join(', ')
      })
    });

    if (!res.ok) {
      alert('Nu s-a putut actualiza intrebarea.');
      return;
    }

    setEditingId(null);
    fetchQuizzes(token);
  };

  const handleDelete = async (id) => {
    if (!isTeacher) {
      alert('Doar profesorul autentificat poate sterge intrebari!');
      return;
    }

    const res = await fetch(`${API_URL}/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (!res.ok) {
      alert('Nu s-a putut sterge intrebarea.');
      return;
    }

    fetchQuizzes(token);
  };

  /* ==================== ECRAN DE INCEPUT COMBINAT (FARA FUNDAL VERDE) ==================== */
  if (!isAuthenticated) {
    const showcaseTopics = [
      'Geografia Romaniei',
      'Europa',
      'Asia',
      'Geografie Mondiala',
      'Hidrologie si Clima',
      'Cartografie si Relief'
    ];

    return (
        <div
            style={{
              minHeight: 'calc(100vh - 84px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
        >
          <div
              style={{
                width: '100%',
                maxWidth: '580px',
                background: '#ffffff',
                color: '#0f172a',
                border: '1px solid #e2e8f0',
                borderRadius: '22px',
                padding: '30px 28px',
                boxShadow: '0 20px 40px -15px rgba(15, 23, 42, 0.1)'
              }}
          >
            <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: '#e0f2fe',
                  color: '#0369a1',
                  padding: '5px 13px',
                  borderRadius: '999px',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  marginBottom: '12px'
                }}
            >
              🧭 Geografie
            </div>

            <h1 style={{ margin: '0 0 8px', fontSize: '1.85rem', fontWeight: 800, color: '#0f172a' }}>
              Teste de geografie
            </h1>
            <p style={{ margin: '0 0 20px', fontSize: '0.93rem', color: '#475569', lineHeight: 1.45 }}>
              Teste interactive pe continente, clima, relief si harta Romaniei. Conecteaza-te pentru a incepe.
            </p>

            <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '10px',
                  marginBottom: '22px'
                }}
            >
              {showcaseTopics.map((name) => {
                const meta = getTopicTheme(name);
                return (
                    <div
                        key={name}
                        style={{
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          borderRadius: '14px',
                          padding: '10px 12px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px'
                        }}
                    >
                      <span style={{ fontSize: '1.35rem' }}>{meta.icon}</span>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '0.86rem', lineHeight: 1.2, color: '#0f172a' }}>
                          {meta.label}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          {meta.note}
                        </div>
                      </div>
                    </div>
                );
              })}
            </div>

            {/* Zona de login integrata direct in panou */}
            <form
                onSubmit={handleLogin}
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '16px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input
                    type="text"
                    placeholder="Utilizator"
                    value={loginUser}
                    onChange={(e) => setLoginUser(e.target.value)}
                />
                <input
                    type="password"
                    placeholder="Parola"
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                />
              </div>

              <button
                  type="submit"
                  style={{
                    background: '#0284c7',
                    color: '#ffffff',
                    border: 'none',
                    padding: '11px 18px',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    fontWeight: 800,
                    fontSize: '0.96rem'
                  }}
              >
                Autentificare
              </button>

              {authError && (
                  <div
                      style={{
                        background: '#fee2e2',
                        color: '#b91c1c',
                        padding: '8px 12px',
                        borderRadius: '10px',
                        fontSize: '0.84rem',
                        fontWeight: 700
                      }}
                  >
                    {authError}
                  </div>
              )}
            </form>
          </div>
        </div>
    );
  }

  /* ==================== INTERFATA AUTENTIFICATA ==================== */
  const currentTheme = getTopicTheme(activeTest);

  return (
      <div style={{ maxWidth: '940px', margin: '0 auto' }}>
        <div
            style={{
              ...cardStyle,
              padding: '14px 20px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px'
            }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '1.25rem' }}>🧭</span>
            <span style={{ fontWeight: 800, fontSize: '1.08rem', color: '#0f172a' }}>
            Geografie
          </span>
            <span
                style={{
                  background: '#e0f2fe',
                  color: '#0369a1',
                  padding: '3px 11px',
                  borderRadius: '999px',
                  fontSize: '0.76rem',
                  fontWeight: 800
                }}
            >
            {isTeacher ? 'PROFESOR' : 'ELEV'}
          </span>
          </div>

          <button
              onClick={handleLogout}
              style={{
                background: '#f8fafc',
                color: '#0f172a',
                border: '1px solid #cbd5e1',
                padding: '7px 15px',
                borderRadius: '10px',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: '0.86rem'
              }}
          >
            Deconectare
          </button>
        </div>

        {/* Selector de teste pentru ELEV */}
        {!isTeacher && (
            <div style={cardStyle}>
              <div style={{ fontWeight: 800, marginBottom: '12px', fontSize: '1.08rem', color: '#0f172a' }}>
                Alege testul
              </div>
              <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: '12px'
                  }}
              >
                {availableTests.map((testName) => {
                  const countInTest =
                      testName === 'TOATE'
                          ? quizzes.length
                          : quizzes.filter((q) => normalizeTestTopic(q.domeniu) === testName).length;
                  const isSelected = activeTest === testName;
                  const theme = getTopicTheme(testName);

                  return (
                      <button
                          key={testName}
                          onClick={() => handleSelectTest(testName)}
                          style={{
                            textAlign: 'left',
                            background: isSelected ? theme.activeBg : theme.lightBg,
                            color: isSelected ? '#ffffff' : '#0f172a',
                            border: isSelected ? '2px solid transparent' : `1px solid ${theme.border}`,
                            padding: '14px 16px',
                            borderRadius: '14px',
                            cursor: 'pointer'
                          }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                          <span style={{ fontSize: '1.35rem' }}>{theme.icon}</span>
                          <span
                              style={{
                                background: isSelected ? 'rgba(255,255,255,0.22)' : '#ffffff',
                                color: isSelected ? '#ffffff' : '#0f172a',
                                padding: '2px 9px',
                                borderRadius: '999px',
                                fontSize: '0.76rem',
                                fontWeight: 700
                              }}
                          >
                      {countInTest}
                    </span>
                        </div>
                        <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>{theme.label}</div>
                        <div style={{ fontSize: '0.78rem', opacity: isSelected ? 0.88 : 0.72 }}>
                          {theme.note}
                        </div>
                      </button>
                  );
                })}
              </div>
            </div>
        )}

        {/* Tab-uri separate pentru PROFESOR */}
        {isTeacher && (
            <div
                style={{
                  ...cardStyle,
                  padding: '14px 20px',
                  display: 'flex',
                  gap: '10px',
                  flexWrap: 'wrap'
                }}
            >
              <button
                  onClick={() => setTeacherSection('CATALOG')}
                  style={{
                    background: teacherSection === 'CATALOG' ? '#0284c7' : '#f8fafc',
                    color: teacherSection === 'CATALOG' ? '#ffffff' : '#0f172a',
                    border: '1px solid #cbd5e1',
                    padding: '9px 16px',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    fontWeight: 700,
                    fontSize: '0.88rem'
                  }}
              >
                Catalog intrebari ({quizzes.length})
              </button>
              <button
                  onClick={() => setTeacherSection('ADAUGA')}
                  style={{
                    background: teacherSection === 'ADAUGA' ? '#0284c7' : '#f8fafc',
                    color: teacherSection === 'ADAUGA' ? '#ffffff' : '#0f172a',
                    border: '1px solid #cbd5e1',
                    padding: '9px 16px',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    fontWeight: 700,
                    fontSize: '0.88rem'
                  }}
              >
                Adauga intrebare noua
              </button>
            </div>
        )}

        {/* Cautare si filtrare */}
        {((isTeacher && teacherSection === 'CATALOG') || (!isTeacher && testStarted)) && (
            <div
                style={{
                  ...cardStyle,
                  padding: '14px 18px',
                  display: 'grid',
                  gridTemplateColumns: isTeacher ? 'repeat(auto-fit, minmax(190px, 1fr))' : '2fr 1fr',
                  gap: '10px'
                }}
            >
              <input
                  type="text"
                  placeholder="Cauta intrebare sau varianta..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
              />
              {isTeacher && (
                  <select value={activeTest} onChange={(e) => handleSelectTest(e.target.value)}>
                    {availableTests.map((t) => (
                        <option key={t} value={t}>
                          {t === 'TOATE' ? 'Toate domeniile' : t}
                        </option>
                    ))}
                  </select>
              )}
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                <option value="TOATE">Toate tipurile</option>
                <option value="UNIC">Raspuns unic</option>
                <option value="MULTIPLU">Raspunsuri multiple</option>
              </select>
            </div>
        )}

        {isTeacher ? (
            teacherSection === 'CATALOG' ? (
                <div style={cardStyle}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', paddingBottom: '10px', borderBottom: '1px solid #e2e8f0' }}>
                    <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>Catalog intrebari</h2>
                    <span style={{ fontSize: '0.86rem', color: '#64748b', fontWeight: 700 }}>
                {filteredQuizzes.length} / {quizzes.length}
              </span>
                  </div>

                  {filteredQuizzes.map((q, index) => {
                    const correctList = parseAnswers(q.raspunsCorect);
                    const isMulti = correctList.length > 1;

                    return (
                        <div
                            key={q.id}
                            style={{
                              background: '#f8fafc',
                              border: '1px solid #e2e8f0',
                              borderRadius: '12px',
                              padding: '16px',
                              marginBottom: '12px'
                            }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '3px 10px', borderRadius: '999px', fontSize: '0.76rem', fontWeight: 800 }}>
                        {q.domeniu}
                      </span>
                              <span style={{ background: '#f1f5f9', color: '#475569', padding: '3px 10px', borderRadius: '999px', fontSize: '0.76rem', fontWeight: 700 }}>
                        {isMulti ? 'Raspunsuri multiple' : 'Raspuns unic'}
                      </span>
                              <span style={{ background: '#dcfce7', color: '#15803d', padding: '3px 10px', borderRadius: '999px', fontSize: '0.76rem', fontWeight: 800 }}>
                        Corect: {correctList.join(', ')}
                      </span>
                            </div>

                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button
                                  onClick={() => startEdit(q)}
                                  style={{ background: '#0284c7', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700 }}
                              >
                                Editeaza
                              </button>
                              <button
                                  onClick={() => handleDelete(q.id)}
                                  style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700 }}
                              >
                                Sterge
                              </button>
                            </div>
                          </div>

                          {editingId === q.id ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
                                <input type="text" value={editForm.intrebare} onChange={(e) => setEditForm({ ...editForm, intrebare: e.target.value })} placeholder="Text intrebare" />
                                <input type="text" value={editForm.domeniu} onChange={(e) => setEditForm({ ...editForm, domeniu: e.target.value })} placeholder="Domeniu" />
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                                  <input type="text" value={editForm.optiuneA} onChange={(e) => setEditForm({ ...editForm, optiuneA: e.target.value })} placeholder="Varianta A" />
                                  <input type="text" value={editForm.optiuneB} onChange={(e) => setEditForm({ ...editForm, optiuneB: e.target.value })} placeholder="Varianta B" />
                                  <input type="text" value={editForm.optiuneC} onChange={(e) => setEditForm({ ...editForm, optiuneC: e.target.value })} placeholder="Varianta C" />
                                  <input type="text" value={editForm.optiuneD} onChange={(e) => setEditForm({ ...editForm, optiuneD: e.target.value })} placeholder="Varianta D" />
                                </div>
                                <input type="text" value={editForm.raspunsCorect} onChange={(e) => setEditForm({ ...editForm, raspunsCorect: e.target.value })} placeholder="Raspuns corect (ex: B sau A, C)" />
                                <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                                  <button onClick={() => handleSaveEdit(q.id)} style={{ background: '#0284c7', color: '#fff', border: 'none', padding: '7px 14px', borderRadius: '8px', cursor: 'pointer', fontWeight: 700 }}>
                                    Salveaza
                                  </button>
                                  <button onClick={() => setEditingId(null)} style={{ background: '#64748b', color: '#fff', border: 'none', padding: '7px 14px', borderRadius: '8px', cursor: 'pointer', fontWeight: 700 }}>
                                    Anuleaza
                                  </button>
                                </div>
                              </div>
                          ) : (
                              <div style={{ marginTop: '10px' }}>
                                <p style={{ fontSize: '1.02rem', fontWeight: 700, marginBottom: '10px', color: '#0f172a' }}>
                                  {index + 1}. {q.intrebare}
                                </p>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '8px', fontSize: '0.9rem' }}>
                                  {['A', 'B', 'C', 'D'].map((opt) => {
                                    const textOpt = q[`optiune${opt}`];
                                    if (!textOpt) return null;
                                    const isCorrectOpt = correctList.includes(opt);
                                    return (
                                        <div
                                            key={opt}
                                            style={{
                                              padding: '8px 12px',
                                              borderRadius: '10px',
                                              background: isCorrectOpt ? '#dcfce7' : '#ffffff',
                                              border: isCorrectOpt ? '1px solid #86efac' : '1px solid #e2e8f0',
                                              fontWeight: isCorrectOpt ? 700 : 500
                                            }}
                                        >
                                          <strong>{opt})</strong> {textOpt} {isCorrectOpt ? '✓' : ''}
                                        </div>
                                    );
                                  })}
                                </div>
                              </div>
                          )}
                        </div>
                    );
                  })}
                </div>
            ) : (
                <div style={cardStyle}>
                  <h3 style={{ marginTop: 0, marginBottom: '14px', fontSize: '1.15rem', fontWeight: 800 }}>
                    Adauga intrebare noua
                  </h3>

                  <form onSubmit={handleAddQuiz} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '10px' }}>
                      <input
                          type="text"
                          placeholder="Textul intrebarii"
                          value={intrebare}
                          onChange={(e) => setIntrebare(e.target.value)}
                      />
                      <input
                          type="text"
                          placeholder="Domeniu (ex: Europa, Asia)"
                          value={domeniu}
                          onChange={(e) => setDomeniu(e.target.value)}
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <input type="text" placeholder="Varianta A" value={optiuneA} onChange={(e) => setOptiuneA(e.target.value)} />
                      <input type="text" placeholder="Varianta B" value={optiuneB} onChange={(e) => setOptiuneB(e.target.value)} />
                      <input type="text" placeholder="Varianta C" value={optiuneC} onChange={(e) => setOptiuneC(e.target.value)} />
                      <input type="text" placeholder="Varianta D" value={optiuneD} onChange={(e) => setOptiuneD(e.target.value)} />
                    </div>

                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <input
                          type="text"
                          placeholder="Raspuns corect (ex: B sau A, C)"
                          value={raspunsCorect}
                          onChange={(e) => setRaspunsCorect(e.target.value)}
                          style={{ flex: '1 1 240px' }}
                      />
                      <button
                          type="submit"
                          style={{
                            background: '#0284c7',
                            color: '#fff',
                            border: 'none',
                            padding: '10px 22px',
                            fontWeight: 800,
                            cursor: 'pointer',
                            borderRadius: '10px'
                          }}
                      >
                        Salveaza intrebarea
                      </button>
                    </div>
                  </form>
                </div>
            )
        ) : !testStarted ? (
            <div
                style={{
                  ...cardStyle,
                  background: currentTheme.lightBg,
                  border: `1px solid ${currentTheme.border}`,
                  padding: '28px 22px'
                }}
            >
              <div style={{ fontSize: '1.8rem', marginBottom: '6px' }}>{currentTheme.icon}</div>
              <h2 style={{ margin: '0 0 6px', fontSize: '1.35rem', fontWeight: 800 }}>{currentTheme.label}</h2>
              <p style={{ color: '#475569', margin: '0 0 18px', maxWidth: '500px', fontSize: '0.92rem' }}>
                {filteredQuizzes.length} intrebari. Cronometrul porneste la apasarea butonului de mai jos, iar corectarea apare la final.
              </p>
              <button
                  onClick={handleStartTest}
                  disabled={filteredQuizzes.length === 0}
                  style={{
                    background: filteredQuizzes.length === 0 ? '#94a3b8' : currentTheme.activeBg,
                    color: '#fff',
                    border: 'none',
                    padding: '11px 24px',
                    borderRadius: '10px',
                    cursor: filteredQuizzes.length === 0 ? 'not-allowed' : 'pointer',
                    fontWeight: 800,
                    fontSize: '0.94rem'
                  }}
              >
                Incepe testul
              </button>
            </div>
        ) : (
            <div style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <button
                      onClick={handleBackToTests}
                      style={{
                        background: '#f8fafc',
                        color: '#0f172a',
                        border: '1px solid #cbd5e1',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '0.84rem',
                        fontWeight: 700
                      }}
                  >
                    Schimba testul
                  </button>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '1.22rem', fontWeight: 800 }}>
                      {currentTheme.icon} {currentTheme.label}
                    </h2>
                    <p style={{ marginTop: '2px', fontSize: '0.84rem', color: '#64748b' }}>
                      {isSubmitted
                          ? 'Test corectat.'
                          : `${filteredQuizzes.length} intrebari · Corectarea apare dupa finalizare.`}
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', fontSize: '0.88rem', fontWeight: 700 }}>
              <span style={{ background: '#f8fafc', border: '1px solid #e2e8f0', padding: '5px 12px', borderRadius: '999px' }}>
                Raspunse: {answeredCount}/{filteredQuizzes.length}
              </span>
                  <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '5px 12px', borderRadius: '999px' }}>
                {formatDuration(elapsedSeconds)}
              </span>
                </div>
              </div>

              <div style={{ height: '7px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden', marginBottom: '20px' }}>
                <div
                    style={{
                      width: `${progressPercent}%`,
                      height: '100%',
                      background: currentTheme.activeBg,
                      transition: 'width 0.25s ease'
                    }}
                />
              </div>

              {testSummary && (
                  <div
                      style={{
                        background: '#dcfce7',
                        border: '1px solid #86efac',
                        padding: '18px',
                        borderRadius: '12px',
                        marginBottom: '20px'
                      }}
                  >
                    <div style={{ fontSize: '1.12rem', fontWeight: 800, color: '#15803d', marginBottom: '6px' }}>
                      Scor: {testSummary.score} / {testSummary.total} ({testSummary.percentage}%)
                    </div>
                    <p style={{ fontSize: '0.88rem', color: '#166534', marginBottom: '12px' }}>
                      Timp: {formatDuration(testSummary.durationSeconds)} · Rezultatul a fost salvat.
                    </p>
                    <button
                        onClick={handleRestartTest}
                        style={{
                          background: '#0284c7',
                          color: '#fff',
                          border: 'none',
                          padding: '8px 16px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontWeight: 700
                        }}
                    >
                      Reia testul
                    </button>
                  </div>
              )}

              {filteredQuizzes.length === 0 ? (
                  <p style={{ color: '#64748b', padding: '14px 0' }}>
                    Nu exista intrebari pentru filtrul selectat.
                  </p>
              ) : (
                  filteredQuizzes.map((q, index) => {
                    const correctList = parseAnswers(q.raspunsCorect);
                    const isMulti = correctList.length > 1;
                    const chosenList = selectedAnswers[q.id] || [];
                    const fb = feedback[q.id];

                    return (
                        <div
                            key={q.id}
                            style={{
                              background: '#f8fafc',
                              border: isSubmitted && fb
                                  ? fb.isCorrect
                                      ? '1px solid #86efac'
                                      : '1px solid #fca5a5'
                                  : '1px solid #e2e8f0',
                              borderRadius: '12px',
                              padding: '18px',
                              marginBottom: '14px'
                            }}
                        >
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap' }}>
                    <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '3px 10px', borderRadius: '999px', fontSize: '0.76rem', fontWeight: 800 }}>
                      {normalizeTestTopic(q.domeniu)}
                    </span>
                            <span style={{ background: '#f1f5f9', color: '#475569', padding: '3px 10px', borderRadius: '999px', fontSize: '0.76rem', fontWeight: 700 }}>
                      {isMulti ? 'Raspunsuri multiple' : 'Raspuns unic'}
                    </span>
                            {isSubmitted && fb && (
                                <span
                                    style={{
                                      background: fb.isCorrect ? '#dcfce7' : '#fee2e2',
                                      color: fb.isCorrect ? '#15803d' : '#b91c1c',
                                      padding: '3px 10px',
                                      borderRadius: '999px',
                                      fontSize: '0.76rem',
                                      fontWeight: 800
                                    }}
                                >
                        {fb.isCorrect ? 'Corect' : 'Gresit'}
                      </span>
                            )}
                          </div>

                          <p style={{ fontSize: '1.03rem', fontWeight: 700, marginBottom: '12px', color: '#0f172a' }}>
                            {index + 1}. {q.intrebare}
                          </p>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: isSubmitted && fb ? '10px' : '4px' }}>
                            {['A', 'B', 'C', 'D'].map((opt) => {
                              const textOpt = q[`optiune${opt}`];
                              if (!textOpt) return null;
                              const isChecked = chosenList.includes(opt);
                              const isCorrectOpt = isSubmitted && correctList.includes(opt);
                              const isWrongChosen = isSubmitted && isChecked && !correctList.includes(opt);

                              let rowBg = isChecked ? '#e0f2fe' : '#ffffff';
                              let rowBorder = isChecked ? '1px solid #38bdf8' : '1px solid #e2e8f0';

                              if (isSubmitted) {
                                if (isCorrectOpt) {
                                  rowBg = '#dcfce7';
                                  rowBorder = '1px solid #86efac';
                                } else if (isWrongChosen) {
                                  rowBg = '#fee2e2';
                                  rowBorder = '1px solid #fca5a5';
                                }
                              }

                              return (
                                  <label
                                      key={opt}
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        gap: '12px',
                                        background: rowBg,
                                        padding: '10px 14px',
                                        borderRadius: '10px',
                                        cursor: isSubmitted ? 'default' : 'pointer',
                                        border: rowBorder
                                      }}
                                  >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                      <input
                                          type={isMulti ? 'checkbox' : 'radio'}
                                          name={`q-${q.id}`}
                                          checked={isChecked}
                                          disabled={isSubmitted}
                                          onChange={() =>
                                              isMulti ? handleToggleMulti(q.id, opt) : handleSelectSingle(q.id, opt)
                                          }
                                          style={{ accentColor: '#0284c7', width: '16px', height: '16px' }}
                                      />
                                      <span style={{ fontWeight: 800, color: '#0284c7' }}>{opt})</span>
                                      <span style={{ fontWeight: 600 }}>{textOpt}</span>
                                    </div>
                                    {isSubmitted && isCorrectOpt && (
                                        <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#15803d' }}>
                              Corect
                            </span>
                                    )}
                                  </label>
                              );
                            })}
                          </div>

                          {isSubmitted && fb && (
                              <div
                                  style={{
                                    marginTop: '8px',
                                    padding: '9px 12px',
                                    borderRadius: '8px',
                                    fontWeight: 700,
                                    fontSize: '0.88rem',
                                    background: fb.isCorrect ? '#dcfce7' : '#fee2e2',
                                    color: fb.isCorrect ? '#15803d' : '#b91c1c'
                                  }}
                              >
                                {fb.text}
                              </div>
                          )}
                        </div>
                    );
                  })
              )}

              {filteredQuizzes.length > 0 && !isSubmitted && (
                  <div style={{ marginTop: '18px', display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                        onClick={handleFinishTest}
                        disabled={isSubmittingTest}
                        style={{
                          background: '#0284c7',
                          color: '#fff',
                          border: 'none',
                          padding: '11px 22px',
                          borderRadius: '10px',
                          cursor: 'pointer',
                          fontWeight: 800,
                          fontSize: '0.94rem'
                        }}
                    >
                      {isSubmittingTest ? 'Se salveaza...' : 'Finalizeaza testul'}
                    </button>
                  </div>
              )}
            </div>
        )}

        {/* Istoric rezultate */}
        <div style={cardStyle}>
          <h3 style={{ marginTop: 0, marginBottom: '12px', fontSize: '1.1rem', fontWeight: 800 }}>
            {isTeacher ? 'Rezultate elevi' : 'Istoric incercari'}
          </h3>
          {attempts.length === 0 ? (
              <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
                Nu exista inca incercari inregistrate.
              </p>
          ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {attempts.slice(0, 10).map((att) => (
                    <div
                        key={att.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '10px',
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          padding: '10px 14px',
                          borderRadius: '10px',
                          fontSize: '0.9rem'
                        }}
                    >
                      <div>
                        <strong>{att.username}</strong> — Scor: <strong>{att.score}/{att.totalQuestions}</strong> ({att.percentage}%)
                      </div>
                      <div style={{ color: '#64748b', fontSize: '0.84rem', fontWeight: 600 }}>
                        Timp: {formatDuration(att.durationSeconds || 0)}
                      </div>
                    </div>
                ))}
              </div>
          )}
        </div>
      </div>
  );
}

export default App;