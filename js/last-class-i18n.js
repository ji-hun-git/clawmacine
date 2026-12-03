// Shares the original game's rcc-lang preference; never translates student writing.
window.LastClassI18N=(()=>{
  let lang='en';try{lang=localStorage.getItem('rcc-lang')==='ko'?'ko':'en';}catch{}
  const dictionary={
    'offline':'오프라인','✓ aboard':'✓ 준비 완료','memory saved':'기록 완료','wandering':'산책 중','EVERYONE SAID YES':'모든 마음이 준비됐어요','ONE LAST JOURNEY':'마지막 여행','Resume class room':'교실 이어가기','Launch rocket now':'지금 로켓 발사','Launch rocket again':'로켓 다시 발사','Rocket in flight':'로켓 비행 중','THE LAST CLASS':'마지막 수업','THE KEEPER OF THIS CLASS':'마지막 수업을 함께하는 선생님',
    'One last lesson, under the same sky\nInvite everyone into the clearing':'같은 하늘 아래, 마지막 수업\n모두를 이 작은 교실로 초대해요',
    'We will leave when every voice is ready\nLet everyone finish in their own time':'모든 마음이 준비되면 떠나요\n각자의 문장을 마칠 때까지 기다려요',
    'Your words are safe with us\nStay a little longer, until everyone is ready':'남긴 문장은 소중히 간직할게요\n모두가 준비될 때까지 조금만 더 함께해요',
    'Shall we take these memories to the moon?\nLeave your words on the board, then say yes':'이 기억을 달까지 가져갈까요?\n칠판에 문장을 남기고 함께 출발해요',
    'A little of this class is on the board now\nYou can wander, or read what the others left':'우리 수업의 한 조각이 칠판에 남았어요\n산책하거나 다른 친구의 문장을 읽어봐요',
    'The chalkboard is waiting beneath the lamp\nWhat will you take with you from this class?':'가로등 아래 칠판이 기다리고 있어요\n이 수업에서 무엇을 가져가고 싶나요?',
    'Open class journal':'수업 수첩 열기','Read our chalkboard':'우리의 칠판 읽기','Chalkboard & final vote':'칠판 쓰기와 마지막 투표','Walk to the chalkboard':'칠판으로 걸어가기',
    'Before we go, one last thing':'떠나기 전에, 마지막 한마디','Written here, together':'우리가 함께 남긴 문장',
    'Leave this memory →':'이 기억 남기기 →','Save & vote for the moon →':'저장하고 출발에 동의하기 →',
    'Your memory is aboard':'기억이 로켓에 실렸어요','Classroom settings saved':'교실 설정을 저장했어요',
    'Teacher paused memories':'선생님이 잠시 멈췄어요','Pause memories':'잠시 멈추기','Play memories':'이어 보기','♫ Music on':'♫ 소리 켜짐','♫ Music off':'♫ 소리 꺼짐',
    'Every little memory':'작고 소중한 기억마다','One last moment, together':'마지막 순간도, 함께','The things we carry':'우리가 가져가는 것들','Let’s take them with us':'이 기억을 함께 가져가요','Some things never really end':'어떤 것은 끝난 뒤에도 남아요','One last journey':'마지막 여행','THE THINGS WE CARRY':'우리가 가져가는 것들',
    'Our memories are coming with us':'우리의 기억도 함께 떠나요','Let’s go to the moon, together':'달까지 함께 가요',
    'Your memories are aboard ✓':'기억이 로켓에 실렸어요 ✓','Write & vote for the moon →':'문장을 남기고 투표하기 →','Edit your chalkboard words ✧':'칠판의 문장 고치기','Write on the chalkboard ✧':'칠판에 문장 남기기',
    'Room open':'교실 열림','Live':'연결됨','Connecting':'연결 중','Reconnecting':'다시 연결 중','Reconnecting to teacher':'선생님에게 다시 연결 중','Connection interrupted':'연결이 잠시 끊어졌어요'
  };
  const labels={
    '.back':'← 게임 선택','#journalToggle':'▤ 수업 수첩','.scene-title>span:first-child':'마지막 장','.scene-title p':'떠나기 전에\n하나의 기억을 더, 함께','#entryTitle':'당신의 자리를 남겨두었어요','.entry>p:not(.eyebrow):not(.entry-note)':'오늘 밤 바다가 참 고요해요\n이름을 알려주고, 조금 더 가까이 와요','label[for="studentName"]':'이름','label[for="roomCode"]':'교실 코드','#joinButton':'교실에 들어가기 →','#createRoom':'마지막 수업 시작','.entry-or>span':'선생님 메뉴','.entry-note':'모두 함께하는 동안 선생님 탭을 열어두세요','.restore-file':'교실 백업 복구',
    '.journal-heading h2':'수업 수첩','.room-heading .eyebrow':'우리의 마지막 수업','.room-code>span':'교실 초대 코드','#copyLink':'학생 초대 링크 복사 ↗','.room-help':'링크를 나누고 모두가 모일 때까지 기다려요','.room-count>span:nth-child(2)':'함께','#openVote':'모두 모였어요 · 마지막 투표 열기','#startCountdown':'기억을 모으고 카운트다운 시작','#launchNow':'지금 발사 · 선생님 결정','#previewEnding':'엔딩 미리 보기 / 다시 보기','#reopenRoom':'교실로 돌아가기 / 출발 취소','#projectorMode':'프로젝터 화면 열기 ↗','#copyProjector':'프로젝터 링크 복사','label:has(#teacherWalk)':'학생들과 함께 걷기','.audio-settings summary':'음악과 교실 설정','label[for="roomCapacity"]':'최대 접속 인원 (200명까지)','label[for="cinematicSeconds"]':'출발 연출 시간 (초)','#saveRoomSettings':'설정 저장','label[for="songFile"]':'다른 음악 불러오기','label[for="musicVolume"]':'음악 음량','label[for="effectsVolume"]':'효과음 음량','#exportMemories':'모두의 문장 저장 ↓','#backupRoom':'전체 교실 복구 백업 저장 ↓','#readBoard':'우리의 칠판 읽기 ↗','#secondaryAction':'친구들의 문장 읽기','#studentHint':'잔디를 누르거나 방향키 / WASD로 걸어요','#rabbitInteract':'E · 칠판',
    '.dialog-intro':'제출한 문장은 이름과 토끼와 함께 엔딩에 나타나요\n작성 중인 초안은 직접 공유를 켤 때만 공개돼요','label:has(#shareDraft)':'작성 중인 초안 실시간 공유','.dialog-foot small':'이 문장은 우리의 엔딩에 남아요\n투표 전까지 수정할 수 있어요','#boardWallTitle':'우리가 함께 남긴 문장','#cancelLaunch':'출발 취소','#skipCinematic':'기억으로 건너뛰기 →','.credits header h2':'우리가 가져가는 것들','.credits header>p:last-child':'우리의 게임은 여기서 끝나지만\n그 안에서 얻은 것은 남아요','#previousMemory':'← 이전','#nextMemory':'다음 →','#replayCredits':'다시 보기','#saveEnding':'문장 저장 ↓','#returnRoom':'엔딩 종료 / 교실로'
  };
  const originals=[];
  for(const [selector,ko] of Object.entries(labels))for(const el of document.querySelectorAll(selector)){
    // Preserve nested inputs inside labels and the recovery file picker.
    const texts=Array.from(el.childNodes).filter(n=>n.nodeType===3&&n.textContent.trim());
    if(el.querySelector('input')&&texts.length)originals.push({node:texts[0],en:texts[0].textContent,ko});
    else if(!el.querySelector('input'))originals.push({node:el,en:el.innerHTML,ko,html:true});
  }

  const t=text=>lang==='ko'?(dictionary[text]||text):text;
  function apply(){document.documentElement.lang=lang;for(const item of originals){if(lang==='ko')item.node.textContent=item.ko;else if(item.html)item.node.innerHTML=item.en;else item.node.textContent=item.en;}document.getElementById('languageToggle').textContent=lang==='ko'?'English':'한국어';dispatchEvent(new Event('lastclasslanguage'));}
  document.getElementById('languageToggle').addEventListener('click',()=>{lang=lang==='ko'?'en':'ko';try{localStorage.setItem('rcc-lang',lang);}catch{}apply();});
  queueMicrotask(apply);return{t,get lang(){return lang;}};
})();
