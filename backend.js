// Firestore adapter; only the presenter subscribes to the collected answers.
(() => {
  let initPromise, db, auth, fs, au, currentWatch;
  const normalize = s => String(s ?? '').normalize('NFC').trim().replace(/\s+/gu,' ').toLocaleLowerCase('ru').replace(/ё/g,'е');
  const clean = s => String(s ?? '').normalize('NFC').trim().replace(/\s+/gu,' ');
  const code = (n=6) => Array.from(crypto.getRandomValues(new Uint8Array(n)), a=>a.toString(16).padStart(2,'0')).join('');
  const wait = () => new Promise(resolve=>setTimeout(resolve,150));
  async function init(){
    if(!window.ELKA_CONFIG)throw Error('Облачная база ещё не подключена. Доступен только демонстрационный экран.');
    if(!initPromise)initPromise=(async()=>{
      const base='https://www.gstatic.com/firebasejs/11.10.0/';
      const [app,A,F]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
      au=A;fs=F;const client=app.initializeApp(window.ELKA_CONFIG);auth=au.getAuth(client);db=fs.getFirestore(client);
      await auth.authStateReady();if(!auth.currentUser)await au.signInAnonymously(auth);
    })().catch(e=>{initPromise=null;throw e;});
    return initPromise;
  }
  const roomRef=id=>fs.doc(db,'rooms',id);
  const roundRef=(id,gen)=>fs.collection(db,'rooms',id,'rounds',String(gen),'answers');
  const answerRef=(id,gen)=>fs.doc(roundRef(id,gen),auth.currentUser.uid);
  function aggregate(docs){let counts=new Map();for(const snap of docs){let w=clean(snap.data().word);if(!w)continue;let n=normalize(w),item=counts.get(n);if(item)item.count++;else counts.set(n,{word:w,normalized:n,count:1});}let words=[...counts.values()].sort((a,b)=>b.count-a.count||a.word.localeCompare(b.word,'ru'));return {words,total:words.reduce((n,w)=>n+w.count,0)};}
  function watchRoom(id){
    if(currentWatch?.id===id)return currentWatch;
    if(currentWatch){currentWatch.off?.();currentWatch.answerOff?.();}
    const w={id,room:null,answers:[],generation:null,error:null,ready:false};currentWatch=w;
    w.off=fs.onSnapshot(roomRef(id),snap=>{
      if(!snap.exists()){w.error=Error('Сеанс не найден.');w.ready=true;return;}
      w.error=null;w.room=snap.data();w.ready=true;
      if(w.room.ownerUid===auth.currentUser.uid&&w.generation!==w.room.generation){
        w.answerOff?.();w.answers=[];w.generation=w.room.generation;
        w.answerOff=fs.onSnapshot(roundRef(id,w.generation),a=>{w.answers=a.docs;w.error=null;},e=>{w.error=e;});
      }
    },e=>{w.error=e;w.ready=true;});
    return w;
  }
  async function state(id){
    const w=watchRoom(id);for(let n=0;!w.ready&&n<80;n++)await wait();if(w.error)throw w.error;if(!w.room)throw Error('Не удалось получить данные. Проверьте интернет.');
    const own=w.room.ownerUid===auth.currentUser.uid;
    return {id,question:w.room.question,open:w.room.open,generation:w.room.generation,isOwner:own,...(own?aggregate(w.answers):{words:[],total:0})};
  }
  async function api(path,body){
    await init();const p=path.split('/'),id=p[1],action=p[2];
    if(p.length===1&&body){const question=clean(body.question);if(!question||question.length>180)throw Error('Введите вопрос до 180 символов.');const id=code();await fs.setDoc(roomRef(id),{question,ownerUid:auth.currentUser.uid,open:true,generation:1,createdAt:fs.serverTimestamp()});return {id,owner:auth.currentUser.uid};}
    if(!id||!/^([a-f0-9]{12})$/.test(id))throw Error('Сеанс не найден.');
    if(!body)return state(id);
    if(action==='answer'){
      const word=clean(body.word);if(!word||word.length>48||word.split(' ').length>5||!/[\p{L}\p{N}]/u.test(word)||/[<>\u0000-\u001f]/u.test(word))throw Error('Введите одно слово или короткое словосочетание (до 48 символов).');
      const ref=answerRef(id,body.generation);
      return fs.runTransaction(db,async tx=>{const room=await tx.get(roomRef(id)),old=await tx.get(ref);if(!room.exists()||!room.data().open)throw Error('Приём ответов завершён.');if(room.data().generation!==body.generation)throw Error('Сеанс обновился. Попробуйте ещё раз.');if(old.exists())return {ok:true,word:old.data().word,already:true};tx.set(ref,{word,createdAt:fs.serverTimestamp()});return {ok:true,word};});
    }
    const room=await fs.getDoc(roomRef(id));if(!room.exists()||room.data().ownerUid!==auth.currentUser.uid)throw Error('Управление доступно только ведущему в исходном браузере.');
    const gen=room.data().generation;
    if(action==='check')return {ok:true};
    if(action==='toggle'){await fs.updateDoc(roomRef(id),{open:body.open===true});return {ok:true};}
    if(action==='reset'){await fs.updateDoc(roomRef(id),{generation:gen+1,open:true});return {ok:true};}
    if(action==='remove'){
      const docs=await fs.getDocs(roundRef(id,gen));const targets=docs.docs.filter(s=>normalize(s.data().word)===body.normalized);
      for(let i=0;i<targets.length;i+=400){const batch=fs.writeBatch(db);targets.slice(i,i+400).forEach(s=>batch.delete(s.ref));await batch.commit();}return {ok:true};
    }
    throw Error('Неизвестный запрос.');
  }
  window.elkaApi=api;
})();
