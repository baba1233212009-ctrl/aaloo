// Протокол WebSocket
const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
const ws = new WebSocket(`${protocol}://${location.host}`);

// Получение сообщений
ws.onmessage = e => {
  const li = document.createElement('li');
  li.textContent = e.data;
  document.getElementById('messages').appendChild(li);
  document.getElementById('messages').scrollTop = 9999;
};

// Отправка сообщений и файлов
function send(){
  const msgInput = document.getElementById('msg');
  const fileInput = document.getElementById('file');

  // Фото
  if(fileInput.files.length > 0){
    const form = new FormData();
    form.append('file', fileInput.files[0]);
    fetch('/upload', { method: 'POST', body: form })
      .then(r => r.json())
      .then(data => {
        if(data.success) ws.send('Фото: ' + data.filename);
      });
    fileInput.value = '';
  }

  // Текст
  if(msgInput.value.trim() !== ''){
    ws.send(msgInput.value);
    msgInput.value = '';
  }
}

// Контакты
fetch('/users')
  .then(r => r.json())
  .then(users => {
    const div = document.getElementById('contacts');
    div.innerHTML = 'Контакты: ' + users.join(', ');
  });