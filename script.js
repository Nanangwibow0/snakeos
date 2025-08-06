const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scale = 20;
const rows = canvas.height / scale;
const columns = canvas.width / scale;

let snake;
let food;
let score = 0;
let wallet = null;
const mintButton = document.getElementById("mint");
const connectButton = document.getElementById("connect");

mintButton.disabled = true;

// Konfigurasi kontrak
const contractAddress = "0xdCeBdb365A1E67587E86fe1B9485Ac2266f4160b";
const contractABI = [
  "function mintScore(uint256 score) public",
  "function hasMinted(address account) view returns (bool)"
];

// Gambar makanan
const foodImg = new Image();
foodImg.src = "logo.jpg";

(async () => {
  if (typeof window.ethereum === "undefined") {
    alert("Please install MetaMask!");
    return;
  }

  connectButton.onclick = async () => {
    try {
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      wallet = accounts[0];
      connectButton.innerText = wallet.slice(0, 6) + "..." + wallet.slice(-4);
    } catch (err) {
      alert("Gagal menyambungkan dompet.");
    }
  };

  mintButton.onclick = async () => {
    if (!wallet) return alert("Hubungkan dompet terlebih dahulu!");
    if (score === 0) return alert("Makan kodok dulu!");

    const provider = new ethers.providers.Web3Provider(window.ethereum);
    const signer = provider.getSigner();
    const contract = new ethers.Contract(contractAddress, contractABI, signer);

    try {
      const alreadyMinted = await contract.hasMinted(wallet);
      if (alreadyMinted) return alert("Kamu sudah pernah mint!");

      const tx = await contract.mintScore(score);
      await tx.wait();

      alert("Mint berhasil!");
    } catch (e) {
      alert("Mint gagal: " + (e?.data?.message || e.message));
    }
  };

  class Snake {
    constructor() {
      this.body = [{ x: 10, y: 10 }];
      this.xSpeed = 1;
      this.ySpeed = 0;
    }

    update() {
      const head = this.body[0];
      let newHead = {
        x: (head.x + this.xSpeed + columns) % columns,
        y: (head.y + this.ySpeed + rows) % rows,
      };

      // Deteksi tabrakan dengan diri sendiri
      for (let i = 1; i < this.body.length; i++) {
        if (this.body[i].x === newHead.x && this.body[i].y === newHead.y) {
          alert("Game Over! Skor kamu: " + score);
          this.body = [{ x: 10, y: 10 }];
          this.xSpeed = 1;
          this.ySpeed = 0;
          score = 0;
          document.getElementById("score").innerText = "Score: 0";
          mintButton.disabled = true;
          placeFood();
          return;
        }
      }

      this.body.unshift(newHead);
      if (newHead.x === food.x && newHead.y === food.y) {
        score++;
        document.getElementById("score").innerText = "Score: " + score;
        mintButton.disabled = false;
        placeFood();
      } else {
        this.body.pop();
      }
    }

    draw() {
      ctx.fillStyle = "#0f0";
      this.body.forEach((part) => {
        ctx.fillRect(part.x * scale, part.y * scale, scale, scale);
      });
    }

    changeDirection(dir) {
      switch (dir) {
        case "ArrowUp": if (this.ySpeed === 0) { this.xSpeed = 0; this.ySpeed = -1; } break;
        case "ArrowDown": if (this.ySpeed === 0) { this.xSpeed = 0; this.ySpeed = 1; } break;
        case "ArrowLeft": if (this.xSpeed === 0) { this.xSpeed = -1; this.ySpeed = 0; } break;
        case "ArrowRight": if (this.xSpeed === 0) { this.xSpeed = 1; this.ySpeed = 0; } break;
      }
    }
  }

  function placeFood() {
    food = {
      x: Math.floor(Math.random() * columns),
      y: Math.floor(Math.random() * rows),
    };
  }

  function drawFood() {
    if (foodImg.complete) {
      ctx.drawImage(foodImg, food.x * scale, food.y * scale, scale, scale);
    } else {
      foodImg.onload = () => {
        ctx.drawImage(foodImg, food.x * scale, food.y * scale, scale, scale);
      };
    }
  }

  function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    snake.update();
    snake.draw();
    drawFood();
  }

  snake = new Snake();
  placeFood();
  window.setInterval(gameLoop, 150);

  window.addEventListener("keydown", (e) => snake.changeDirection(e.key));
})();
