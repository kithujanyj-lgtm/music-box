
const firebaseConfig = {
  apiKey: "AIzaSyBNqMy67H97hcfN3CYcAGhp3oHHea6744g",
  authDomain: "boxs-65042.firebaseapp.com",
  databaseURL: "https://boxs-65042-default-rtdb.firebaseio.com",
  projectId: "boxs-65042",
  storageBucket: "boxs-65042.firebasestorage.app",
  messagingSenderId: "342988526246",
  appId: "1:342988526246:web:037803619ef661619c1a67"
};


firebase.initializeApp(firebaseConfig);
const notebook = firebase.database().ref("boxs");


// variables
const count = document.getElementById("count");
const songs = document.getElementById("songs");
const addSong = document.getElementById("add-song");
const removeSong = document.getElementById("remove-song");
const hint = document.getElementById("hint");
const writeBox = document.getElementById("writeBoxDialog");
const form = document.getElementById("form");
const nameInput = document.getElementById("nameInput");
const messageInput = document.getElementById("messageInput");
const file = document.getElementById("file");
const formCancel = document.getElementById("formCancel");
const readBox = document.getElementById("readBox");
const readPicture = document.getElementById("readPicture");
const readMessage = document.getElementById("readMessage");
const readName = document.getElementById("readName");
const closeButton = document.getElementById("closeButton");
const visualizerBox = document.getElementById("visualizerBox");
const songTitle = document.getElementById("songTitle");
const audio = document.getElementById("audio");
const canvas = document.getElementById("canvas");
const closeVisualizer = document.getElementById("closeVisualizer");
const ctx = canvas.getContext("2d");

let songCount = 0;
let placing = false;
let tapX = 0;
let tapY = 0;

let audioCtx;
let analyzer;
let data;
let source;
let animationStarted = false;


addSong.onclick = () => {
    placing = true;
    hint.textContent = "Click an empty space to place your box!";
};


formCancel.onclick = () => {
    writeBox.close();
};

function showSong(song, key) {
    const image = document.createElement("img");

    image.src = song.picture;
    image.className = "song";

    // keep boxes inside the placement area
    image.style.left = song.x + "%";
    image.style.top = song.y + "%";

    image.dataset.key = key;

    image.addEventListener("click", function (event) {
        event.stopPropagation();

        if (placing) return;

        readPicture.src = song.picture;
        readMessage.textContent = song.message;
        readName.textContent = "Song: " + song.name;

        readBox.showModal();
    });
    songs.appendChild(image);
    songCount = songCount + 1;
    count.textContent = "Songs in the box: " + songCount;
}

notebook.on("child_added", function (snapshot) {
    showSong(snapshot.val(), snapshot.key);
});


notebook.on("child_removed", function (snapshot) {
    const image = songs.querySelector(
        '[data-key="' + snapshot.key + '"]'
    );

    if (image) {
        image.remove();
        songCount = songCount - 1;
        count.textContent = "Songs in the box: " + songCount;
    }
});


songs.addEventListener("click", function (event) {
    if (!placing) return;

    if (event.target !== songs) return;

    const box = songs.getBoundingClientRect();

    tapX = Math.max(0, Math.min(85,
        (event.clientX - box.left) / box.width * 100
    ));

    tapY = Math.max(0, Math.min(85,
        (event.clientY - box.top) / box.height * 100
    ));

    placing = false;

    hint.textContent = "Choose your box and write your message!";
    writeBox.showModal();
});


// song
form.onsubmit = async (event) => {
    event.preventDefault();

    const name = nameInput.value.trim();
    const message = messageInput.value.trim();
    const musicFile = file.files[0];

    const selectedBox = form.querySelector(
        "input[name='box']:checked"
    );

    if (!selectedBox || !musicFile || !name || !message) {
        alert("Please fill in everything!");
        return;
    }

    const picture = selectedBox.value;

    try {
        await notebook.push({
            name: name,
            message: message,
            picture: picture,
            x: tapX,
            y: tapY
        });

        songTitle.textContent = name;
        audio.src = URL.createObjectURL(musicFile);

        writeBox.close();
        visualizerBox.showModal();

        form.reset();

    } catch (error) {
        console.error("Firebase error:", error);
        alert("Your box couldn't be saved. Check the console!");
    }
};


// close read popup
closeButton.onclick = () => {
    readBox.close();
};


// remove most recently added song
removeSong.onclick = async () => {
    try {
        const snapshot = await notebook.limitToLast(1).once("value");

        snapshot.forEach(function (child) {
            child.ref.remove();
        });
    } catch (error) {
        console.error("Remove error:", error);
        alert("Couldn't remove the box!");
    }
};


// visualizer
audio.onplay = async () => {
    if (!audioCtx) {
        audioCtx = new AudioContext();

        source = audioCtx.createMediaElementSource(audio);
        analyzer = audioCtx.createAnalyser();

        source.connect(analyzer);
        analyzer.connect(audioCtx.destination);

        analyzer.fftSize = 256;
        analyzer.smoothingTimeConstant = 0.8;

        data = new Uint8Array(analyzer.fftSize);
    }

    await audioCtx.resume();

    if (!animationStarted) {
        animationStarted = true;
        draw();
    }
};


// waveform
function draw() {
    requestAnimationFrame(draw);

    if (!analyzer) return;

    analyzer.getByteTimeDomainData(data);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.beginPath();

    const sliceWidth = canvas.width / data.length;
    let x = 0;

    for (let i = 0; i < data.length; i++) {
        const v = data[i] / 128;
        const y = (v * canvas.height) / 2;

        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }

        x += sliceWidth;
    }

    ctx.strokeStyle = "#a78bfa";
    ctx.lineWidth = 6;
    ctx.shadowBlur = 7;
    ctx.shadowColor = "#59369c";

    ctx.stroke();
    ctx.shadowBlur = 0;
}


// close visualizer
closeVisualizer.onclick = () => {
    audio.pause();
    visualizerBox.close();
};