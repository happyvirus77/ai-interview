import { useEffect, useRef, useState } from 'react';
import { generateInterviewFeedback } from './api/openai';
import { isSupabaseConfigured, supabase } from './api/supabase';

const fields = ['프론트엔드', '백엔드', 'AI 개발자', '디자이너', '마케터'];
const difficulties = ['초급', '중급', '고급'];
const SAVED_ANSWERS_KEY = 'ai-interview-saved-answers';

const createSavedAnswerId = () => {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const interviewQuestions = [
  {
    field: '프론트엔드',
    difficulty: '초급',
    questions: [
      'HTML, CSS, JavaScript가 각각 어떤 역할을 하는지 설명해 주세요.',
      'React 컴포넌트란 무엇이고 왜 사용하는지 설명해 주세요.',
      'props와 state의 차이를 예시와 함께 설명해 주세요.',
      '반응형 웹을 구현할 때 주로 사용하는 CSS 방법은 무엇인가요?',
      '브라우저가 웹 페이지를 렌더링하는 기본 과정을 설명해 주세요.',
    ],
  },
  {
    field: '프론트엔드',
    difficulty: '중급',
    questions: [
      'useEffect의 의존성 배열은 어떤 역할을 하나요?',
      'React에서 불필요한 리렌더링을 줄이는 방법을 설명해 주세요.',
      'CSR과 SSR의 차이와 각각의 장단점을 설명해 주세요.',
      '상태 관리 라이브러리를 사용하는 기준은 무엇인가요?',
      '웹 접근성을 고려한 UI를 만들 때 확인해야 할 요소는 무엇인가요?',
    ],
  },
  {
    field: '프론트엔드',
    difficulty: '고급',
    questions: [
      '대규모 React 애플리케이션의 컴포넌트 구조를 어떻게 설계하시나요?',
      '번들 사이즈를 줄이기 위한 최적화 전략을 설명해 주세요.',
      '렌더링 성능 문제를 진단하고 개선한 경험을 설명해 주세요.',
      '마이크로 프론트엔드 구조의 장단점과 적용 기준을 설명해 주세요.',
      '프론트엔드 테스트 전략을 단위, 통합, E2E 관점에서 설명해 주세요.',
    ],
  },
  {
    field: '백엔드',
    difficulty: '초급',
    questions: [
      'HTTP 메서드 GET과 POST의 차이를 설명해 주세요.',
      'REST API란 무엇이고 어떤 특징이 있나요?',
      '데이터베이스에서 primary key가 필요한 이유는 무엇인가요?',
      '서버와 클라이언트의 역할을 간단히 설명해 주세요.',
      '환경 변수를 사용하는 이유는 무엇인가요?',
    ],
  },
  {
    field: '백엔드',
    difficulty: '중급',
    questions: [
      '인증과 인가의 차이를 설명해 주세요.',
      'JWT 기반 인증 방식의 장단점을 설명해 주세요.',
      '데이터베이스 인덱스가 성능에 미치는 영향을 설명해 주세요.',
      '트랜잭션의 ACID 특성을 설명해 주세요.',
      'API 에러 응답 구조를 설계할 때 고려할 점은 무엇인가요?',
    ],
  },
  {
    field: '백엔드',
    difficulty: '고급',
    questions: [
      '대용량 트래픽을 처리하기 위한 서버 아키텍처를 설명해 주세요.',
      '캐싱 전략을 설계할 때 고려해야 할 무효화 문제를 설명해 주세요.',
      '분산 시스템에서 데이터 정합성을 유지하는 방법을 설명해 주세요.',
      '메시지 큐를 도입해야 하는 상황과 장단점을 설명해 주세요.',
      '장애 대응과 모니터링 체계를 어떻게 설계하시겠습니까?',
    ],
  },
  {
    field: 'AI 개발자',
    difficulty: '초급',
    questions: [
      '머신러닝과 딥러닝의 차이를 설명해 주세요.',
      '지도학습과 비지도학습의 차이를 예시로 설명해 주세요.',
      '학습 데이터와 테스트 데이터를 나누는 이유는 무엇인가요?',
      '과적합이란 무엇이고 왜 문제가 되나요?',
      '정확도 외에 모델 성능을 평가하는 지표에는 무엇이 있나요?',
    ],
  },
  {
    field: 'AI 개발자',
    difficulty: '중급',
    questions: [
      'precision과 recall의 차이를 설명해 주세요.',
      '데이터 전처리 과정에서 결측치를 다루는 방법을 설명해 주세요.',
      '하이퍼파라미터 튜닝은 어떤 방식으로 진행하시나요?',
      '오버피팅이 무엇이고 어떤 상황에서 자주 발생하는지 설명해 주세요.',
      '모델 배포 후 성능 저하를 감지하는 방법은 무엇인가요?',
    ],
  },
  {
    field: 'AI 개발자',
    difficulty: '고급',
    questions: [
      'LLM 기반 서비스에서 hallucination을 줄이는 방법을 설명해 주세요.',
      'RAG 구조를 설계할 때 검색 정확도를 높이는 전략은 무엇인가요?',
      '모델 추론 비용과 지연 시간을 최적화하는 방법을 설명해 주세요.',
      'AI 모델의 편향을 측정하고 완화하는 방법을 설명해 주세요.',
      '온라인 학습과 배치 학습의 차이와 적용 기준을 설명해 주세요.',
    ],
  },
  {
    field: '디자이너',
    difficulty: '초급',
    questions: [
      'UI와 UX의 차이를 설명해 주세요.',
      '좋은 버튼 디자인을 위해 고려해야 할 요소는 무엇인가요?',
      '색상과 타이포그래피가 사용자 경험에 미치는 영향을 설명해 주세요.',
      '와이어프레임을 만드는 목적은 무엇인가요?',
      '사용자 페르소나란 무엇이고 왜 필요한가요?',
    ],
  },
  {
    field: '디자이너',
    difficulty: '중급',
    questions: [
      '디자인 시스템을 도입하면 어떤 장점이 있나요?',
      '사용자 테스트를 진행하는 절차를 설명해 주세요.',
      '접근성을 고려한 디자인 원칙을 설명해 주세요.',
      '프로덕트 디자인에서 데이터를 어떻게 활용하시나요?',
      '개발자와 협업할 때 디자인 전달 품질을 높이는 방법은 무엇인가요?',
    ],
  },
  {
    field: '디자이너',
    difficulty: '고급',
    questions: [
      '복잡한 제품에서 정보 구조를 설계하는 접근법을 설명해 주세요.',
      '디자인 시스템의 컴포넌트 확장 기준을 어떻게 정하시나요?',
      '비즈니스 목표와 사용자 경험이 충돌할 때 어떻게 조율하시나요?',
      '프로덕트 지표를 개선한 디자인 의사결정 사례를 설명해 주세요.',
      'A/B 테스트 결과를 디자인 개선에 반영하는 과정을 설명해 주세요.',
    ],
  },
  {
    field: '마케터',
    difficulty: '초급',
    questions: [
      '타깃 고객을 정의할 때 어떤 정보를 확인하시나요?',
      '브랜드 인지도와 전환율의 차이를 설명해 주세요.',
      '콘텐츠 마케팅이란 무엇이고 어떤 장점이 있나요?',
      '마케팅 캠페인의 성과를 확인하는 기본 지표는 무엇인가요?',
      '고객 여정이란 무엇인지 설명해 주세요.',
    ],
  },
  {
    field: '마케터',
    difficulty: '중급',
    questions: [
      '퍼널 단계별로 적합한 마케팅 전략을 설명해 주세요.',
      'CAC와 LTV의 관계를 설명해 주세요.',
      '광고 소재를 개선할 때 어떤 데이터를 우선 확인하시나요?',
      'SEO와 퍼포먼스 마케팅의 차이를 설명해 주세요.',
      '리텐션을 높이기 위한 캠페인 아이디어를 설명해 주세요.',
    ],
  },
  {
    field: '마케터',
    difficulty: '고급',
    questions: [
      '그로스 실험 가설 설정과 검증 절차를 설명해 주세요.',
      '어트리뷰션 모델을 선택할 때 고려할 점은 무엇인가요?',
      '브랜드 캠페인과 퍼포먼스 캠페인의 예산 배분 기준을 설명해 주세요.',
      '데이터 기반 마케팅 조직에서 대시보드를 어떻게 설계하시나요?',
      '시장 포지셔닝 전략을 수립하는 과정을 설명해 주세요.',
    ],
  },
];

const features = [
  {
    title: 'AI 질문 생성',
    description: '직무와 난이도에 맞춘 실전형 면접 질문을 빠르게 생성합니다.',
  },
  {
    title: '답변 기록',
    description: '작성한 답변을 저장하고 다시 보며 면접 준비 흐름을 정리합니다.',
  },
  {
    title: 'GPT 피드백',
    description: '장점, 개선점, 추천 답변 예시를 구체적인 카드로 확인합니다.',
  },
  {
    title: '실전 반복 연습',
    description: '질문 생성부터 답변 작성, 저장, 피드백까지 한 화면에서 반복합니다.',
  },
];

const initialFeedbackState = {
  strengths: '',
  improvements: '',
  sampleAnswer: '',
  scores: {
    logic: 0,
    delivery: 0,
    jobFit: 0,
    specificity: 0,
  },
};

const normalizeScore = (score) => {
  const numericScore = Number(score);

  if (!Number.isFinite(numericScore)) {
    return 0;
  }

  return Math.min(100, Math.max(0, Math.round(numericScore)));
};

const getAuthErrorMessage = (message) => {
  const normalizedMessage = message.toLowerCase();

  if (normalizedMessage.includes('invalid login credentials')) {
    return '이메일 또는 비밀번호가 올바르지 않습니다.';
  }

  if (normalizedMessage.includes('email not confirmed')) {
    return '이메일 인증이 완료되지 않았습니다. 메일함을 확인해 주세요.';
  }

  if (normalizedMessage.includes('user already registered')) {
    return '이미 가입된 이메일입니다. 로그인해 주세요.';
  }

  if (normalizedMessage.includes('password')) {
    return '비밀번호 조건을 확인해 주세요.';
  }

  return message;
};

const createDraftScores = (answer) => {
  const trimmed = answer.trim();
  const wordLikeChunks = trimmed.split(/\s+/).filter(Boolean).length;
  const sentenceCount = trimmed.split(/[.!?。！？\n]+/).filter(Boolean).length;
  const hasNumber = /\d/.test(trimmed);
  const hasResultKeyword = /(결과|성과|개선|증가|감소|해결|기여|달성)/.test(trimmed);
  const hasRoleKeyword = /(역할|담당|진행|설계|구현|분석|협업|관리)/.test(trimmed);
  const lengthScore = Math.min(35, Math.floor(trimmed.length / 8));
  const structureScore = Math.min(25, sentenceCount * 6);
  const detailScore = (hasNumber ? 12 : 0) + (hasResultKeyword ? 12 : 0) + (hasRoleKeyword ? 10 : 0);
  const baseScore = 35 + lengthScore + structureScore;

  return {
    logic: normalizeScore(baseScore + (sentenceCount >= 3 ? 10 : 0)),
    delivery: normalizeScore(45 + Math.min(35, wordLikeChunks * 2) + (sentenceCount >= 2 ? 10 : 0)),
    jobFit: normalizeScore(45 + detailScore + Math.min(20, Math.floor(trimmed.length / 20))),
    specificity: normalizeScore(35 + detailScore + (hasNumber ? 15 : 0)),
  };
};

function App() {
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioStreamRef = useRef(null);
  const [selectedField, setSelectedField] = useState(fields[0]);
  const [selectedDifficulty, setSelectedDifficulty] = useState(difficulties[0]);
  const [randomQuestion, setRandomQuestion] = useState('');
  const [questionAnimationKey, setQuestionAnimationKey] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingStatus, setRecordingStatus] = useState('녹음 대기 중');
  const [recordingError, setRecordingError] = useState('');
  const [recordedAudioUrl, setRecordedAudioUrl] = useState('');
  const [recordedAudioDataUrl, setRecordedAudioDataUrl] = useState('');
  const [recordedAudioType, setRecordedAudioType] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [isFeedbackLoading, setIsFeedbackLoading] = useState(false);
  const [feedbackError, setFeedbackError] = useState('');
  const [savedAnswers, setSavedAnswers] = useState(() => {
    const storedAnswers = localStorage.getItem(SAVED_ANSWERS_KEY);

    if (!storedAnswers) {
      return [];
    }

    try {
      const parsedAnswers = JSON.parse(storedAnswers);
      return Array.isArray(parsedAnswers) ? parsedAnswers : [];
    } catch {
      return [];
    }
  });
  const [saveStatus, setSaveStatus] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authMode, setAuthMode] = useState('login');
  const [authError, setAuthError] = useState('');
  const [authStatus, setAuthStatus] = useState('');
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [editingAnswerId, setEditingAnswerId] = useState(null);
  const [editingAnswerText, setEditingAnswerText] = useState('');

  const trimmedAnswer = answerText.trim();
  const canUseAnswer = Boolean(trimmedAnswer);
  const canRequestFeedback = canUseAnswer && !isFeedbackLoading;
  const isRecordingFinalizing = recordingStatus === '녹음 파일 저장 중';

  useEffect(() => {
    localStorage.setItem(SAVED_ANSWERS_KEY, JSON.stringify(savedAnswers));
  }, [savedAnswers]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthError('Supabase 환경 변수가 설정되지 않았습니다.');
      setIsAuthLoading(false);
      return undefined;
    }

    let isMounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!isMounted) {
        return;
      }

      if (error) {
        setAuthError(getAuthErrorMessage(error.message));
      }

      setCurrentUser(data.session?.user ?? null);
      setIsAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUser(session?.user ?? null);
      setIsAuthLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    return () => {
      mediaRecorderRef.current?.stop?.();
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());

      if (recordedAudioUrl) {
        URL.revokeObjectURL(recordedAudioUrl);
      }
    };
  }, [recordedAudioUrl]);

  const getQuestionsBySelection = (field, difficulty) => {
    return (
      interviewQuestions.find(
        (item) => item.field === field && item.difficulty === difficulty
      )?.questions ?? []
    );
  };

  const getCurrentQuestion = () => {
    const questions = getQuestionsBySelection(selectedField, selectedDifficulty);
    const fallbackQuestion = questions[Math.floor(Math.random() * questions.length)];
    return randomQuestion || fallbackQuestion || '직접 작성한 면접 답변';
  };

  const clearFeedback = () => {
    setFeedback(null);
    setFeedbackError('');
    setIsFeedbackLoading(false);
  };

  const handleSelectField = (field) => {
    setSelectedField(field);
    setRandomQuestion('');
    setAnswerText('');
    setSaveStatus('');
    clearFeedback();
  };

  const handleSelectDifficulty = (difficulty) => {
    setSelectedDifficulty(difficulty);
    setRandomQuestion('');
    setAnswerText('');
    setSaveStatus('');
    clearFeedback();
  };

  const handleRandomQuestion = () => {
    const questions = getQuestionsBySelection(selectedField, selectedDifficulty);
    const nextQuestion = questions[Math.floor(Math.random() * questions.length)];
    setRandomQuestion(nextQuestion);
    setAnswerText('');
    setSaveStatus('');
    clearFeedback();
    setQuestionAnimationKey((currentKey) => currentKey + 1);
  };

  const handleAnswerChange = (event) => {
    setAnswerText(event.target.value);
    setSaveStatus('');
    setFeedbackError('');
  };

  const handleStartRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setRecordingError('이 브라우저에서는 음성 녹음을 지원하지 않습니다.');
      setRecordingStatus('녹음 사용 불가');
      return;
    }

    try {
      setRecordingError('');
      setRecordingStatus('마이크 권한 요청 중');

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);

      audioChunksRef.current = [];
      setRecordedAudioDataUrl('');
      setRecordedAudioType('');
      audioStreamRef.current = stream;
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.addEventListener('dataavailable', (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      });

      mediaRecorder.addEventListener('stop', () => {
        const audioType = mediaRecorder.mimeType || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, {
          type: audioType,
        });
        const reader = new FileReader();

        if (recordedAudioUrl) {
          URL.revokeObjectURL(recordedAudioUrl);
        }

        setRecordedAudioUrl(URL.createObjectURL(audioBlob));
        setRecordedAudioType(audioType);
        setRecordingStatus('녹음 파일 저장 중');
        setIsRecording(false);
        stream.getTracks().forEach((track) => track.stop());
        audioStreamRef.current = null;
        mediaRecorderRef.current = null;

        reader.addEventListener('loadend', () => {
          if (typeof reader.result === 'string') {
            setRecordedAudioDataUrl(reader.result);
            setRecordingStatus('녹음 완료');
          }
        });
        reader.readAsDataURL(audioBlob);
      });

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingStatus('녹음 중');
    } catch (error) {
      const isPermissionError =
        error instanceof DOMException &&
        (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError');

      setRecordingError(
        isPermissionError
          ? '마이크 권한이 거부되었습니다. 브라우저 주소창의 권한 설정에서 마이크를 허용해 주세요.'
          : '마이크를 사용할 수 없습니다. 장치 연결 또는 브라우저 권한을 확인해 주세요.'
      );
      setRecordingStatus('녹음 실패');
      setIsRecording(false);
    }
  };

  const handleStopRecording = () => {
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') {
      return;
    }

    setRecordingStatus('녹음 저장 중');
    mediaRecorderRef.current.stop();
  };

  const handleGenerateFeedback = async () => {
    if (!canUseAnswer) {
      setFeedbackError('피드백을 받으려면 먼저 답변을 입력해 주세요.');
      return;
    }

    const questionToReview = getCurrentQuestion();
    setRandomQuestion(questionToReview);
    setFeedback(null);
    setFeedbackError('');
    setIsFeedbackLoading(true);

    try {
      const nextFeedback = await generateInterviewFeedback({
        field: selectedField,
        difficulty: selectedDifficulty,
        question: questionToReview,
        answer: trimmedAnswer,
      });
      setFeedback({
        ...initialFeedbackState,
        ...nextFeedback,
        scores: {
          ...initialFeedbackState.scores,
          ...(nextFeedback.scores ?? {}),
        },
      });
    } catch (error) {
      setFeedbackError(
        error instanceof Error
          ? error.message
          : '피드백을 생성하는 중 문제가 발생했습니다.'
      );
    } finally {
      setIsFeedbackLoading(false);
    }
  };

  const handleSaveAnswer = () => {
    if (!canUseAnswer) {
      setSaveStatus('답변을 입력해야 저장할 수 있어요.');
      return;
    }

    if (isRecording || isRecordingFinalizing) {
      setSaveStatus('녹음을 종료하고 파일 저장이 끝난 뒤 답변을 저장해 주세요.');
      return;
    }

    const questionToSave = getCurrentQuestion();

    const savedAnswer = {
      id: createSavedAnswerId(),
      field: selectedField,
      difficulty: selectedDifficulty,
      question: questionToSave,
      answer: trimmedAnswer,
      audioDataUrl: recordedAudioDataUrl,
      audioType: recordedAudioType,
      feedback,
      savedAt: new Date().toLocaleString('ko-KR', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    };

    setSavedAnswers((currentAnswers) => [savedAnswer, ...currentAnswers]);
    setRandomQuestion(questionToSave);
    setAnswerText('');

    if (recordedAudioUrl) {
      URL.revokeObjectURL(recordedAudioUrl);
    }

    setRecordedAudioUrl('');
    setRecordedAudioDataUrl('');
    setRecordedAudioType('');
    setRecordingStatus('녹음 대기 중');
    setSaveStatus('답변이 저장되었습니다.');
    clearFeedback();
  };

  const handleStartEdit = (savedAnswer) => {
    setEditingAnswerId(savedAnswer.id);
    setEditingAnswerText(savedAnswer.answer);
  };

  const handleCancelEdit = () => {
    setEditingAnswerId(null);
    setEditingAnswerText('');
  };

  const handleUpdateAnswer = (answerId) => {
    if (!editingAnswerText.trim()) {
      return;
    }

    setSavedAnswers((currentAnswers) =>
      currentAnswers.map((answer) =>
        answer.id === answerId
          ? {
              ...answer,
              answer: editingAnswerText.trim(),
              feedback: null,
              updatedAt: new Date().toLocaleString('ko-KR', {
                dateStyle: 'medium',
                timeStyle: 'short',
              }),
            }
          : answer
      )
    );
    setEditingAnswerId(null);
    setEditingAnswerText('');
  };

  const handleDeleteAnswer = (answerId) => {
    const shouldDelete = window.confirm('이 답변을 삭제할까요?');

    if (!shouldDelete) {
      return;
    }

    setSavedAnswers((currentAnswers) =>
      currentAnswers.filter((answer) => answer.id !== answerId)
    );

    if (editingAnswerId === answerId) {
      handleCancelEdit();
    }
  };

  const handlePlaySavedAudio = async (audioDataUrl) => {
    try {
      await new Audio(audioDataUrl).play();
    } catch {
      window.alert('녹음 파일을 재생할 수 없습니다.');
    }
  };

  const handleAuthSubmit = async (mode) => {
    const trimmedEmail = authEmail.trim();

    if (!isSupabaseConfigured || !supabase) {
      setAuthError('Supabase URL과 Anon Key를 .env에 설정해 주세요.');
      return;
    }

    if (!trimmedEmail || !authPassword) {
      setAuthError('이메일과 비밀번호를 모두 입력해 주세요.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setAuthError('올바른 이메일 형식으로 입력해 주세요.');
      return;
    }

    if (authPassword.length < 6) {
      setAuthError('비밀번호는 6자 이상 입력해 주세요.');
      return;
    }

    setAuthError('');
    setAuthStatus('');
    setAuthMode(mode);
    setIsAuthLoading(true);

    const { data, error } =
      mode === 'signup'
        ? await supabase.auth.signUp({
            email: trimmedEmail,
            password: authPassword,
          })
        : await supabase.auth.signInWithPassword({
            email: trimmedEmail,
            password: authPassword,
          });

    setIsAuthLoading(false);

    if (error) {
      setAuthError(getAuthErrorMessage(error.message));
      return;
    }

    if (mode === 'signup' && !data.session) {
      setAuthStatus('회원가입이 완료되었습니다. 이메일 인증을 완료한 뒤 로그인해 주세요.');
      setAuthPassword('');
      return;
    }

    setCurrentUser(data.user ?? null);
    setAuthPassword('');
  };

  const handleLogout = async () => {
    if (!supabase) {
      setCurrentUser(null);
      return;
    }

    setIsAuthLoading(true);
    const { error } = await supabase.auth.signOut();
    setIsAuthLoading(false);

    if (error) {
      setAuthError(getAuthErrorMessage(error.message));
      return;
    }

    setCurrentUser(null);
    setAuthPassword('');
    setAuthStatus('');
    setAuthError('');
  };

  const feedbackCards = feedback
    ? [
        { title: '장점', content: feedback.strengths },
        { title: '개선점', content: feedback.improvements },
        { title: '추천 답변 예시', content: feedback.sampleAnswer },
      ]
    : [];
  const activeScores = feedback ? feedback.scores : createDraftScores(answerText);
  const shouldShowScorePanel = canUseAnswer || Boolean(feedback);
  const scoreCards = shouldShowScorePanel
    ? [
        { title: '논리성', score: normalizeScore(activeScores?.logic) },
        { title: '전달력', score: normalizeScore(activeScores?.delivery) },
        { title: '직무 적합성', score: normalizeScore(activeScores?.jobFit) },
        { title: '구체성', score: normalizeScore(activeScores?.specificity) },
      ]
    : [];
  const averageScore = scoreCards.length
    ? Math.round(
        scoreCards.reduce((total, card) => total + card.score, 0) / scoreCards.length
      )
    : 0;

  if (!currentUser) {
    return (
      <div className="app auth-app">
        <section className="auth-screen" aria-labelledby="auth-title">
          <div className="auth-copy">
            <a className="brand" href="/" aria-label="AI 면접 연습 홈">
              <span className="brand-mark">AI</span>
              <span>면접 연습</span>
            </a>
            <p className="eyebrow">AI Interview Practice</p>
            <h1 id="auth-title">면접 답변을 기록하고 피드백을 받아보세요</h1>
            <p className="hero-description">
              이메일로 로그인하거나 회원가입한 뒤 질문 생성, 음성 녹음, GPT 피드백을 한 화면에서 사용할 수 있습니다.
            </p>
          </div>

          <form className="auth-card" onSubmit={(event) => event.preventDefault()}>
            <div className="auth-mode-tabs" aria-label="인증 모드">
              <button
                className={authMode === 'login' ? 'is-selected' : ''}
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                }}
              >
                로그인
              </button>
              <button
                className={authMode === 'signup' ? 'is-selected' : ''}
                type="button"
                onClick={() => {
                  setAuthMode('signup');
                  setAuthError('');
                }}
              >
                회원가입
              </button>
            </div>

            <label className="auth-field">
              <span>이메일</span>
              <input
                type="email"
                value={authEmail}
                onChange={(event) => {
                  setAuthEmail(event.target.value);
                  setAuthError('');
                }}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </label>

            <label className="auth-field">
              <span>비밀번호</span>
              <input
                type="password"
                value={authPassword}
                onChange={(event) => {
                  setAuthPassword(event.target.value);
                  setAuthError('');
                }}
                placeholder="6자 이상 입력"
                autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
              />
            </label>

            {authError && (
              <p className="auth-error" aria-live="polite">
                {authError}
              </p>
            )}

            {authStatus && (
              <p className="auth-status" aria-live="polite">
                {authStatus}
              </p>
            )}

            <div className="auth-actions">
              <button
                className="auth-primary-button"
                type="button"
                onClick={() => handleAuthSubmit('login')}
                disabled={isAuthLoading}
              >
                {isAuthLoading && authMode === 'login' ? '로그인 중...' : '로그인'}
              </button>
              <button
                className="auth-secondary-button"
                type="button"
                onClick={() => handleAuthSubmit('signup')}
                disabled={isAuthLoading}
              >
                {isAuthLoading && authMode === 'signup' ? '가입 중...' : '회원가입'}
              </button>
            </div>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="site-header">
        <a className="brand" href="/" aria-label="AI 면접 연습 홈">
          <span className="brand-mark">AI</span>
          <span>면접 연습</span>
        </a>

        <nav className="nav-links" aria-label="주요 메뉴">
          <a href="#intro">소개</a>
          <a href="#features">기능</a>
          <a href="#practice">연습 시작</a>
          <span className="user-email">{currentUser.email}</span>
          <button
            className="logout-button"
            type="button"
            onClick={handleLogout}
            disabled={isAuthLoading}
          >
            {isAuthLoading ? '처리 중...' : '로그아웃'}
          </button>
        </nav>
      </header>

      <main>
        <section className="hero-section" id="intro">
          <div className="hero-copy">
            <p className="eyebrow">AI Interview Practice</p>
            <h1>GPT와 함께 면접 답변을 더 선명하게 다듬으세요</h1>
            <p className="hero-description">
              직무별 질문을 생성하고 답변을 작성하면 GPT가 장점, 개선점,
              추천 답변 예시를 카드로 정리해 줍니다.
            </p>

            <div className="hero-actions" id="practice">
              <button className="primary-button" type="button" onClick={handleRandomQuestion}>
                면접 질문 생성
              </button>
              <a className="secondary-button" href="#features">
                기능 살펴보기
              </a>
            </div>

            <div className="field-selector" aria-label="면접 연습 설정">
              <div className="selector-group">
                <p className="field-label">면접 분야 선택</p>
                <div className="field-buttons">
                  {fields.map((field) => (
                    <button
                      className={`field-button ${selectedField === field ? 'is-selected' : ''}`}
                      type="button"
                      key={field}
                      onClick={() => handleSelectField(field)}
                      aria-pressed={selectedField === field}
                    >
                      {field}
                    </button>
                  ))}
                </div>
              </div>

              <div className="selector-group">
                <p className="field-label">질문 난이도 선택</p>
                <div className="field-buttons difficulty-buttons">
                  {difficulties.map((difficulty) => (
                    <button
                      className={`field-button ${selectedDifficulty === difficulty ? 'is-selected' : ''}`}
                      type="button"
                      key={difficulty}
                      onClick={() => handleSelectDifficulty(difficulty)}
                      aria-pressed={selectedDifficulty === difficulty}
                    >
                      {difficulty}
                    </button>
                  ))}
                </div>
              </div>

              <p className="selected-field">
                현재 선택: <strong>{selectedField}</strong> / 난이도{' '}
                <strong>{selectedDifficulty}</strong>
              </p>

              <div
                className={`question-preview ${randomQuestion ? 'has-question' : ''}`}
                key={questionAnimationKey}
                aria-live="polite"
              >
                <span className="question-label">생성된 면접 질문</span>
                <p>
                  {randomQuestion ||
                    '분야와 난이도를 선택한 뒤 면접 질문 생성을 눌러 보세요.'}
                </p>
              </div>

              <div className="answer-box">
                <label className="answer-label" htmlFor="answer-input">
                  답변 작성
                </label>
                <textarea
                  id="answer-input"
                  value={answerText}
                  onChange={handleAnswerChange}
                  placeholder="여기에 면접 답변을 작성해 보세요. 실제 경험, 역할, 결과를 포함하면 더 좋은 피드백을 받을 수 있습니다."
                  rows="6"
                />
                <div className="answer-meta">
                  <span>줄바꿈을 포함해 입력한 그대로 피드백에 반영됩니다.</span>
                  <strong>{answerText.length}자</strong>
                </div>

                <div className="recording-panel">
                  <div className="recording-status-row">
                    <span className={`recording-dot ${isRecording ? 'is-recording' : ''}`} />
                    <span>{recordingStatus}</span>
                  </div>

                  <div className="recording-actions">
                    <button
                      className="record-button"
                      type="button"
                      onClick={handleStartRecording}
                      disabled={isRecording}
                    >
                      녹음 시작
                    </button>
                    <button
                      className="record-button stop-record-button"
                      type="button"
                      onClick={handleStopRecording}
                      disabled={!isRecording}
                    >
                      녹음 종료
                    </button>
                  </div>

                  {recordedAudioUrl && (
                    <audio className="recording-player" controls src={recordedAudioUrl}>
                      녹음 파일을 재생할 수 없습니다.
                    </audio>
                  )}

                  {recordingError && (
                    <p className="recording-error" aria-live="polite">
                      {recordingError}
                    </p>
                  )}
                </div>

                <div className="answer-actions">
                  <button
                    className="feedback-button"
                    type="button"
                    onClick={handleGenerateFeedback}
                    disabled={!canRequestFeedback}
                  >
                    {isFeedbackLoading ? 'GPT 피드백 생성 중...' : 'GPT 피드백 받기'}
                  </button>
                  <button
                    className="save-answer-button"
                    type="button"
                    onClick={handleSaveAnswer}
                    disabled={!canUseAnswer || isRecording || isRecordingFinalizing}
                  >
                    답변 저장
                  </button>
                </div>
                <p className="save-status" aria-live="polite">
                  {saveStatus ||
                    (randomQuestion
                      ? '답변을 입력하면 저장하거나 GPT 피드백을 받을 수 있습니다.'
                      : '질문을 생성하지 않아도 현재 분야와 난이도 기준으로 저장됩니다.')}
                </p>
              </div>

              {shouldShowScorePanel && (
                <section className="score-section" aria-label="점수와 그래프">
                  <div className="feedback-heading">
                    <p className="field-label">점수 분석</p>
                    <span>{feedback ? 'GPT 평가' : '입력 기반 미리보기'}</span>
                  </div>

                  <div className="score-summary-card">
                    <span>평균 점수</span>
                    <strong>{averageScore}</strong>
                    <small>/ 100</small>
                  </div>

                  <div className="score-card-grid" aria-label="100점 기준 점수 그래프">
                    {scoreCards.map((card) => (
                      <article
                        className="score-card"
                        key={card.title}
                        style={{ '--score-value': `${card.score}%` }}
                      >
                        <div className="score-card-topline">
                          <span>{card.title}</span>
                          <strong>{card.score}</strong>
                        </div>
                        <div
                          className="score-bar"
                          role="img"
                          aria-label={`${card.title} ${card.score}점`}
                        >
                          <span />
                        </div>
                        <small>100점 기준</small>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {(isFeedbackLoading || feedbackError || feedback) && (
                <section className="feedback-section" aria-live="polite">
                  <div className="feedback-heading">
                    <p className="field-label">GPT 피드백</p>
                    {isFeedbackLoading && <span>답변 분석 중</span>}
                  </div>

                  {isFeedbackLoading && (
                    <div className="feedback-loading" role="status">
                      <span className="loading-spinner" aria-hidden="true" />
                      <p>답변의 강점과 개선 방향을 정리하고 있습니다.</p>
                    </div>
                  )}

                  {feedbackError && <p className="feedback-error">{feedbackError}</p>}

                  {feedback && (
                    <>
                      <div className="feedback-card-grid">
                        {feedbackCards.map((card) => (
                          <article className="feedback-card" key={card.title}>
                            <h3>{card.title}</h3>
                            <p>{card.content}</p>
                          </article>
                        ))}
                      </div>
                    </>
                  )}
                </section>
              )}

              {savedAnswers.length > 0 && (
                <div className="saved-answers" aria-label="저장된 답변 목록">
                  <div className="saved-heading">
                    <p className="field-label">저장된 답변</p>
                    <span>{savedAnswers.length}개</span>
                  </div>

                  <div className="saved-answer-list">
                    {savedAnswers.map((savedAnswer) => {
                      const isEditing = editingAnswerId === savedAnswer.id;

                      return (
                        <article
                          className={`saved-answer-card ${isEditing ? 'is-editing' : ''}`}
                          key={savedAnswer.id}
                        >
                          <div className="saved-card-meta">
                            <span>
                              {savedAnswer.field} · {savedAnswer.difficulty}
                            </span>
                            <time>{savedAnswer.savedAt}</time>
                          </div>
                          <h3>{savedAnswer.question}</h3>

                          {isEditing ? (
                            <div className="edit-answer-box">
                              <textarea
                                value={editingAnswerText}
                                onChange={(event) => setEditingAnswerText(event.target.value)}
                                rows="5"
                                aria-label="저장된 답변 수정"
                              />
                              <div className="answer-meta">
                                <span>수정 중인 답변</span>
                                <strong>{editingAnswerText.length}자</strong>
                              </div>
                              <div className="card-actions">
                                <button
                                  className="card-action-button primary-action"
                                  type="button"
                                  onClick={() => handleUpdateAnswer(savedAnswer.id)}
                                  disabled={!editingAnswerText.trim()}
                                >
                                  수정 완료
                                </button>
                                <button
                                  className="card-action-button"
                                  type="button"
                                  onClick={handleCancelEdit}
                                >
                                  취소
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <p>{savedAnswer.answer}</p>
                              {savedAnswer.audioDataUrl && (
                                <div className="saved-audio-card">
                                  <div className="saved-audio-heading">
                                    <strong>녹음 답변</strong>
                                    <span>재생 버튼으로 확인</span>
                                  </div>
                                  <button
                                    className="play-audio-button"
                                    type="button"
                                    onClick={() => handlePlaySavedAudio(savedAnswer.audioDataUrl)}
                                  >
                                    재생
                                  </button>
                                  <audio
                                    className="saved-audio-player"
                                    controls
                                    src={savedAnswer.audioDataUrl}
                                  >
                                    저장된 녹음 파일을 재생할 수 없습니다.
                                  </audio>
                                </div>
                              )}
                              {savedAnswer.feedback && (
                                <div className="saved-feedback-summary">
                                  <strong>저장된 GPT 피드백</strong>
                                  <span>{savedAnswer.feedback.strengths}</span>
                                </div>
                              )}
                              {savedAnswer.updatedAt && (
                                <span className="updated-time">
                                  수정됨 {savedAnswer.updatedAt}
                                </span>
                              )}
                              <div className="card-actions">
                                <button
                                  className="card-action-button"
                                  type="button"
                                  onClick={() => handleStartEdit(savedAnswer)}
                                >
                                  수정
                                </button>
                                <button
                                  className="card-action-button danger-action"
                                  type="button"
                                  onClick={() => handleDeleteAnswer(savedAnswer.id)}
                                >
                                  삭제
                                </button>
                              </div>
                            </>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="hero-panel" aria-label="면접 연습 상태 요약">
            <div>
              <span className="panel-label">오늘의 연습</span>
              <strong>{savedAnswers.length}개</strong>
            </div>
            <div>
              <span className="panel-label">답변 글자 수</span>
              <strong>{answerText.length}자</strong>
            </div>
            <div>
              <span className="panel-label">개선 포인트</span>
              <strong>{feedback ? '확인 완료' : '대기 중'}</strong>
            </div>
          </div>
        </section>

        <section className="features-section" id="features" aria-labelledby="features-title">
          <div className="section-heading">
            <p className="eyebrow">Core Features</p>
            <h2 id="features-title">면접 준비에 필요한 AI 기능</h2>
          </div>

          <div className="feature-grid">
            {features.map((feature, index) => (
              <article className="feature-card" key={feature.title}>
                <span className="feature-number">{String(index + 1).padStart(2, '0')}</span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
