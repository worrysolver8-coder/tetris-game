// テトリスゲームクラス
class TetrisGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.nextCanvas = document.getElementById('nextCanvas');
        this.nextCtx = this.nextCanvas.getContext('2d');
        
        // ゲーム設定
        this.BOARD_WIDTH = 10;
        this.BOARD_HEIGHT = 20;
        this.BLOCK_SIZE = 30;
        
        // ゲーム状態
        this.board = [];
        this.currentPiece = null;
        this.nextPiece = null;
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        this.gameRunning = false;
        this.isPaused = false;
        this.dropTime = 0;
        this.dropInterval = 1000; // 1秒
        this.baseDropInterval = 1000;
        this.randomSpeedMultiplier = 1;
        
        // パーティクルシステム
        this.particles = [];
        
        // 可愛いテトリミノの定義
        this.tetrominoes = {
            I: {
                shape: [
                    [0, 0, 0, 0],
                    [1, 1, 1, 1],
                    [0, 0, 0, 0],
                    [0, 0, 0, 0]
                ],
                motif: 'candy',
                color: '#FF69B4',
                emoji: '🍭'
            },
            O: {
                shape: [
                    [1, 1],
                    [1, 1]
                ],
                motif: 'star',
                color: '#FFD700',
                emoji: '⭐'
            },
            T: {
                shape: [
                    [0, 1, 0],
                    [1, 1, 1],
                    [0, 0, 0]
                ],
                motif: 'cat',
                color: '#DDA0DD',
                emoji: '🐱'
            },
            S: {
                shape: [
                    [0, 1, 1],
                    [1, 1, 0],
                    [0, 0, 0]
                ],
                motif: 'heart',
                color: '#FF1493',
                emoji: '💖'
            },
            Z: {
                shape: [
                    [1, 1, 0],
                    [0, 1, 1],
                    [0, 0, 0]
                ],
                motif: 'bunny',
                color: '#FFB6C1',
                emoji: '🐰'
            },
            J: {
                shape: [
                    [1, 0, 0],
                    [1, 1, 1],
                    [0, 0, 0]
                ],
                motif: 'donut',
                color: '#98FB98',
                emoji: '🍩'
            },
            L: {
                shape: [
                    [0, 0, 1],
                    [1, 1, 1],
                    [0, 0, 0]
                ],
                motif: 'cupcake',
                color: '#F0E68C',
                emoji: '🧁'
            }
        };
        
        // アニメーション状態
        this.blockAnimations = [];
        this.lastMoveTime = 0;
        
        this.init();
    }
    
    init() {
        // ボードの初期化
        this.board = Array(this.BOARD_HEIGHT).fill().map(() => Array(this.BOARD_WIDTH).fill(0));
        
        // イベントリスナーの設定
        this.setupEventListeners();
        
        // 新しいゲームを開始
        this.newGame();
    }
    
    setupEventListeners() {
        // キーボードイベント
        document.addEventListener('keydown', (e) => {
            if (!this.gameRunning || this.isPaused) return;
            
            switch(e.code) {
                case 'ArrowLeft':
                    e.preventDefault();
                    this.movePiece(-1, 0);
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    this.movePiece(1, 0);
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    this.movePiece(0, 1);
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    this.rotatePiece();
                    break;
                case 'Space':
                    e.preventDefault();
                    this.togglePause();
                    break;
            }
        });
        
        // ボタンイベント
        document.getElementById('pauseBtn').addEventListener('click', () => {
            this.togglePause();
        });
        
        document.getElementById('newGameBtn').addEventListener('click', () => {
            this.newGame();
        });
        
        document.getElementById('restartBtn').addEventListener('click', () => {
            this.newGame();
        });
    }
    
    newGame() {
        this.board = Array(this.BOARD_HEIGHT).fill().map(() => Array(this.BOARD_WIDTH).fill(0));
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        this.gameRunning = true;
        this.isPaused = false;
        this.dropTime = 0;
        this.baseDropInterval = 1000;
        this.dropInterval = 1000;
        this.randomSpeedMultiplier = 1;
        this.particles = [];
        
        this.currentPiece = this.createPiece();
        this.nextPiece = this.createPiece();
        
        this.updateUI();
        this.hideGameOver();
        
        // ポップな開始音のプレースホルダー
        this.playStartSound();
        
        this.gameLoop();
    }
    
    createPiece() {
        const types = Object.keys(this.tetrominoes);
        const type = types[Math.floor(Math.random() * types.length)];
        const tetromino = this.tetrominoes[type];
        
        // ランダムな落下速度を設定（0.5倍から2倍の範囲）
        this.randomSpeedMultiplier = 0.5 + Math.random() * 1.5;
        this.dropInterval = this.baseDropInterval / this.randomSpeedMultiplier;
        
        return {
            type: type,
            shape: tetromino.shape,
            color: tetromino.color,
            motif: tetromino.motif,
            emoji: tetromino.emoji,
            x: Math.floor(this.BOARD_WIDTH / 2) - Math.floor(tetromino.shape[0].length / 2),
            y: 0,
            expression: 'happy'
        };
    }
    
    gameLoop() {
        if (!this.gameRunning) return;
        
        const now = Date.now();
        
        if (!this.isPaused) {
            if (now - this.dropTime > this.dropInterval) {
                this.dropPiece();
                this.dropTime = now;
            }
            
            // パーティクルの更新
            this.updateParticles();
        }
        
        this.draw();
        requestAnimationFrame(() => this.gameLoop());
    }
    
    dropPiece() {
        if (this.canMove(this.currentPiece, 0, 1)) {
            this.currentPiece.y++;
        } else {
            this.placePiece();
            this.clearLines();
            this.spawnNextPiece();
            
            if (this.isGameOver()) {
                this.endGame();
            }
        }
    }
    
    movePiece(dx, dy) {
        if (this.canMove(this.currentPiece, dx, dy)) {
            this.currentPiece.x += dx;
            this.currentPiece.y += dy;
            // 移動時にハッピーな表情
            this.currentPiece.expression = 'happy';
            this.lastMoveTime = Date.now();
        } else if (dx !== 0) {
            // 壁にぶつかった時の表情
            this.currentPiece.expression = 'surprised';
            setTimeout(() => {
                if (this.currentPiece) {
                    this.currentPiece.expression = 'happy';
                }
            }, 500);
        }
    }
    
    rotatePiece() {
        const rotated = this.rotate(this.currentPiece.shape);
        const originalShape = this.currentPiece.shape;
        
        this.currentPiece.shape = rotated;
        
        if (!this.canMove(this.currentPiece, 0, 0)) {
            // 回転できない場合は元に戻す
            this.currentPiece.shape = originalShape;
        }
    }
    
    rotate(matrix) {
        const N = matrix.length;
        const rotated = Array(N).fill().map(() => Array(N).fill(0));
        
        for (let i = 0; i < N; i++) {
            for (let j = 0; j < N; j++) {
                rotated[j][N - 1 - i] = matrix[i][j];
            }
        }
        
        return rotated;
    }
    
    canMove(piece, dx, dy) {
        const newX = piece.x + dx;
        const newY = piece.y + dy;
        
        for (let y = 0; y < piece.shape.length; y++) {
            for (let x = 0; x < piece.shape[y].length; x++) {
                if (piece.shape[y][x]) {
                    const boardX = newX + x;
                    const boardY = newY + y;
                    
                    if (boardX < 0 || boardX >= this.BOARD_WIDTH || 
                        boardY >= this.BOARD_HEIGHT || 
                        (boardY >= 0 && this.board[boardY][boardX])) {
                        return false;
                    }
                }
            }
        }
        
        return true;
    }
    
    placePiece() {
        for (let y = 0; y < this.currentPiece.shape.length; y++) {
            for (let x = 0; x < this.currentPiece.shape[y].length; x++) {
                if (this.currentPiece.shape[y][x]) {
                    const boardX = this.currentPiece.x + x;
                    const boardY = this.currentPiece.y + y;
                    
                    if (boardY >= 0) {
                        this.board[boardY][boardX] = {
                            color: this.currentPiece.color,
                            motif: this.currentPiece.motif,
                            emoji: this.currentPiece.emoji,
                            expression: 'neutral'
                        };
                    }
                }
            }
        }
    }
    
    clearLines() {
        let linesCleared = 0;
        
        for (let y = this.BOARD_HEIGHT - 1; y >= 0; y--) {
            if (this.board[y].every(cell => cell !== 0)) {
                // ライン消去時にブロックを悲しい表情にする
                for (let x = 0; x < this.BOARD_WIDTH; x++) {
                    if (this.board[y][x] && typeof this.board[y][x] === 'object') {
                        this.board[y][x].expression = 'sad';
                    }
                }
                // 少し待ってから消去
                setTimeout(() => {
                    this.board.splice(y, 1);
                    this.board.unshift(Array(this.BOARD_WIDTH).fill(0));
                }, 300);
                linesCleared++;
                y++; // 同じ行を再チェック
            }
        }
        
        if (linesCleared > 0) {
            this.lines += linesCleared;
            this.score += this.calculateScore(linesCleared);
            this.level = Math.floor(this.lines / 10) + 1;
            this.baseDropInterval = Math.max(50, 1000 - (this.level - 1) * 50);
            this.dropInterval = this.baseDropInterval / this.randomSpeedMultiplier;
            
            // ハートパーティクルエフェクトを生成
            this.createHeartParticles(linesCleared);
            
            // キラキラ効果音のプレースホルダー
            this.playSparkleSound();
            
            this.updateUI();
        }
    }
    
    calculateScore(linesCleared) {
        const baseScore = [0, 100, 300, 500, 800];
        return baseScore[linesCleared] * this.level;
    }
    
    spawnNextPiece() {
        this.currentPiece = this.nextPiece;
        this.nextPiece = this.createPiece();
        this.drawNextPiece();
    }
    
    isGameOver() {
        return !this.canMove(this.currentPiece, 0, 0);
    }
    
    endGame() {
        this.gameRunning = false;
        this.showGameOver();
    }
    
    togglePause() {
        if (!this.gameRunning) return;
        
        this.isPaused = !this.isPaused;
        const pauseBtn = document.getElementById('pauseBtn');
        pauseBtn.textContent = this.isPaused ? '再開' : '一時停止';
    }
    
    draw() {
        // ボードをクリア
        this.ctx.fillStyle = '#1a202c';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // グリッドを描画
        this.drawGrid();
        
        // 配置済みのブロックを描画
        this.drawBoard();
        
        // 現在のピースを描画
        if (this.currentPiece) {
            this.drawPiece(this.currentPiece);
        }
        
        // 次のピースを描画
        this.drawNextPiece();
        
        // パーティクルを描画
        this.drawParticles();
        
        // 一時停止メッセージ
        if (this.isPaused) {
            this.drawPauseMessage();
        }
    }
    
    drawGrid() {
        this.ctx.strokeStyle = '#2d3748';
        this.ctx.lineWidth = 1;
        
        for (let x = 0; x <= this.BOARD_WIDTH; x++) {
            this.ctx.beginPath();
            this.ctx.moveTo(x * this.BLOCK_SIZE, 0);
            this.ctx.lineTo(x * this.BLOCK_SIZE, this.canvas.height);
            this.ctx.stroke();
        }
        
        for (let y = 0; y <= this.BOARD_HEIGHT; y++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y * this.BLOCK_SIZE);
            this.ctx.lineTo(this.canvas.width, y * this.BLOCK_SIZE);
            this.ctx.stroke();
        }
    }
    
    drawBoard() {
        for (let y = 0; y < this.BOARD_HEIGHT; y++) {
            for (let x = 0; x < this.BOARD_WIDTH; x++) {
                if (this.board[y][x]) {
                    this.drawCuteBlock(x, y, this.board[y][x]);
                }
            }
        }
    }
    
    drawPiece(piece) {
        for (let y = 0; y < piece.shape.length; y++) {
            for (let x = 0; x < piece.shape[y].length; x++) {
                if (piece.shape[y][x]) {
                    this.drawCuteBlock(piece.x + x, piece.y + y, {
                        color: piece.color,
                        motif: piece.motif,
                        emoji: piece.emoji,
                        expression: piece.expression
                    });
                }
            }
        }
    }
    
    drawCuteBlock(x, y, blockData) {
        const pixelX = x * this.BLOCK_SIZE;
        const pixelY = y * this.BLOCK_SIZE;
        const size = this.BLOCK_SIZE - 4;
        const centerX = pixelX + this.BLOCK_SIZE / 2;
        const centerY = pixelY + this.BLOCK_SIZE / 2;
        
        // 可愛い背景の描画
        this.ctx.save();
        
        // グラデーション背景
        const gradient = this.ctx.createRadialGradient(
            centerX, centerY, 0,
            centerX, centerY, size / 2
        );
        
        if (typeof blockData === 'string') {
            // 古い形式のサポート
            gradient.addColorStop(0, blockData);
            gradient.addColorStop(1, this.darkenColor(blockData, 0.3));
        } else {
            gradient.addColorStop(0, blockData.color);
            gradient.addColorStop(0.7, blockData.color);
            gradient.addColorStop(1, this.darkenColor(blockData.color, 0.4));
        }
        
        this.ctx.fillStyle = gradient;
        
        // 丸みを帯びた形状
        this.ctx.beginPath();
        this.ctx.roundRect(pixelX + 2, pixelY + 2, size, size, 8);
        this.ctx.fill();
        
        // 光沢効果
        const highlight = this.ctx.createLinearGradient(
            pixelX + 2, pixelY + 2,
            pixelX + 2, pixelY + size / 3
        );
        highlight.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
        highlight.addColorStop(1, 'rgba(255, 255, 255, 0)');
        
        this.ctx.fillStyle = highlight;
        this.ctx.beginPath();
        this.ctx.roundRect(pixelX + 2, pixelY + 2, size, size / 3, 8);
        this.ctx.fill();
        
        // 可愛い境界線
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.roundRect(pixelX + 2, pixelY + 2, size, size, 8);
        this.ctx.stroke();
        
        // 表情とモチーフの描画
        if (typeof blockData === 'object' && blockData.motif) {
            this.drawBlockExpression(centerX, centerY, blockData);
        }
        
        this.ctx.restore();
    }
    
    drawBlockExpression(centerX, centerY, blockData) {
        this.ctx.save();
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        
        // メインのモチーフ（絵文字）
        this.ctx.font = '16px Arial';
        this.ctx.fillText(blockData.emoji, centerX, centerY - 2);
        
        // 表情の描画
        const expressions = {
            happy: { eyes: '◕', mouth: '‿' },
            sad: { eyes: '◔', mouth: '︵' },
            surprised: { eyes: '◉', mouth: 'o' },
            neutral: { eyes: '●', mouth: '－' }
        };
        
        const expr = expressions[blockData.expression] || expressions.happy;
        
        // 目
        this.ctx.font = 'bold 6px Arial';
        this.ctx.fillStyle = '#333';
        this.ctx.fillText(expr.eyes, centerX - 4, centerY + 6);
        this.ctx.fillText(expr.eyes, centerX + 4, centerY + 6);
        
        // 口
        this.ctx.font = 'bold 8px Arial';
        this.ctx.fillText(expr.mouth, centerX, centerY + 10);
        
        this.ctx.restore();
    }
    
    darkenColor(color, amount) {
        // 色を暗くするヘルパー関数
        const hex = color.replace('#', '');
        const r = Math.max(0, parseInt(hex.substr(0, 2), 16) - Math.round(255 * amount));
        const g = Math.max(0, parseInt(hex.substr(2, 2), 16) - Math.round(255 * amount));
        const b = Math.max(0, parseInt(hex.substr(4, 2), 16) - Math.round(255 * amount));
        
        return `rgb(${r}, ${g}, ${b})`;
    }
    
    drawNextPiece() {
        // 次のピース用キャンバスをクリア
        const gradient = this.nextCtx.createLinearGradient(0, 0, 0, this.nextCanvas.height);
        gradient.addColorStop(0, '#FFF0F5');
        gradient.addColorStop(1, '#F0F8FF');
        this.nextCtx.fillStyle = gradient;
        this.nextCtx.fillRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
        
        if (this.nextPiece) {
            const blockSize = 20;
            const offsetX = (this.nextCanvas.width - this.nextPiece.shape[0].length * blockSize) / 2;
            const offsetY = (this.nextCanvas.height - this.nextPiece.shape.length * blockSize) / 2;
            
            // 一時的にコンテキストを保存
            const originalCtx = this.ctx;
            this.ctx = this.nextCtx;
            const originalBlockSize = this.BLOCK_SIZE;
            this.BLOCK_SIZE = blockSize;
            
            for (let y = 0; y < this.nextPiece.shape.length; y++) {
                for (let x = 0; x < this.nextPiece.shape[y].length; x++) {
                    if (this.nextPiece.shape[y][x]) {
                        const blockX = (offsetX + x * blockSize) / blockSize;
                        const blockY = (offsetY + y * blockSize) / blockSize;
                        
                        this.drawCuteBlock(blockX, blockY, {
                            color: this.nextPiece.color,
                            motif: this.nextPiece.motif,
                            emoji: this.nextPiece.emoji,
                            expression: 'happy'
                        });
                    }
                }
            }
            
            // コンテキストを復元
            this.ctx = originalCtx;
            this.BLOCK_SIZE = originalBlockSize;
        }
    }
    
    drawPauseMessage() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '24px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('一時停止中', this.canvas.width / 2, this.canvas.height / 2);
        this.ctx.fillText('Spaceキーで再開', this.canvas.width / 2, this.canvas.height / 2 + 30);
    }
    
    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('level').textContent = this.level;
        document.getElementById('lines').textContent = this.lines;
    }
    
    showGameOver() {
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('gameOverScreen').classList.remove('hidden');
    }
    
    hideGameOver() {
        document.getElementById('gameOverScreen').classList.add('hidden');
    }
    
    // パーティクルシステム関連のメソッド
    createHeartParticles(linesCleared) {
        const particleCount = linesCleared * 12; // より多くのパーティクル
        
        for (let i = 0; i < particleCount; i++) {
            // ハートと星をランダムに選択
            const isHeart = Math.random() < 0.6; // 60%の確率でハート
            
            const particle = {
                x: Math.random() * this.canvas.width,
                y: this.canvas.height + Math.random() * 50, // 画面下から少しランダムに
                vx: (Math.random() - 0.5) * 6, // より大きな横方向の速度
                vy: -Math.random() * 12 - 3, // より強い上向きの速度
                life: 1.0,
                decay: 0.015, // より長く表示
                size: Math.random() * 20 + 15, // より大きなサイズ
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 0.3,
                type: isHeart ? 'heart' : 'star',
                // 色のバリエーション
                color: isHeart ? 
                    ['#FF69B4', '#FF1493', '#FFB6C1', '#FF6347'][Math.floor(Math.random() * 4)] :
                    ['#FFD700', '#FFA500', '#FFFF00', '#FF69B4'][Math.floor(Math.random() * 4)],
                // 輝きエフェクト用
                sparkle: Math.random() < 0.3,
                sparklePhase: Math.random() * Math.PI * 2
            };
            this.particles.push(particle);
        }
        
        // 特別なエフェクト：4ライン同時消去時
        if (linesCleared === 4) {
            this.createSpecialExplosion();
        }
    }
    
    createSpecialExplosion() {
        // 画面中央から大きな爆発エフェクト
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        
        for (let i = 0; i < 20; i++) {
            const angle = (Math.PI * 2 * i) / 20;
            const speed = 8 + Math.random() * 4;
            
            const particle = {
                x: centerX,
                y: centerY,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 1.5,
                decay: 0.01,
                size: 25 + Math.random() * 15,
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 0.4,
                type: i % 2 === 0 ? 'heart' : 'star',
                color: ['#FF69B4', '#FFD700', '#FF1493', '#FFA500'][Math.floor(Math.random() * 4)],
                sparkle: true,
                sparklePhase: Math.random() * Math.PI * 2,
                special: true // 特別なパーティクルマーク
            };
            this.particles.push(particle);
        }
    }
    
    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            
            // パーティクルの位置を更新
            particle.x += particle.vx;
            particle.y += particle.vy;
            
            // 重力効果（特別なパーティクルは軽い）
            const gravity = particle.special ? 0.1 : 0.2;
            particle.vy += gravity;
            
            // 空気抵抗
            particle.vx *= 0.99;
            particle.vy *= 0.99;
            
            particle.rotation += particle.rotationSpeed;
            
            // 輝きエフェクトの更新
            if (particle.sparkle) {
                particle.sparklePhase += 0.2;
            }
            
            // ライフを減少
            particle.life -= particle.decay;
            
            // ライフが0以下になったら削除
            if (particle.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }
    
    drawParticles() {
        this.ctx.save();
        
        for (const particle of this.particles) {
            this.ctx.save();
            this.ctx.globalAlpha = particle.life;
            this.ctx.translate(particle.x, particle.y);
            this.ctx.rotate(particle.rotation);
            this.ctx.scale(particle.size / 20, particle.size / 20);
            
            // 輝きエフェクト
            if (particle.sparkle) {
                const sparkleAlpha = (Math.sin(particle.sparklePhase) + 1) / 2 * 0.5;
                this.ctx.shadowColor = particle.color;
                this.ctx.shadowBlur = 20;
                this.ctx.globalAlpha *= (1 + sparkleAlpha);
            }
            
            // パーティクルタイプに応じて描画
            if (particle.type === 'heart') {
                this.drawHeart(particle.color);
            } else {
                this.drawStar(particle.color);
            }
            
            this.ctx.restore();
        }
        
        this.ctx.restore();
    }
    
    drawHeart(color = '#ff69b4') {
        this.ctx.fillStyle = color;
        this.ctx.strokeStyle = this.darkenColor(color, 0.2);
        this.ctx.lineWidth = 2;
        
        this.ctx.beginPath();
        this.ctx.moveTo(0, 5);
        
        // 左側のハート
        this.ctx.bezierCurveTo(-10, -5, -20, -5, -20, 0);
        this.ctx.bezierCurveTo(-20, 5, -15, 10, 0, 20);
        
        // 右側のハート
        this.ctx.bezierCurveTo(15, 10, 20, 5, 20, 0);
        this.ctx.bezierCurveTo(20, -5, 10, -5, 0, 5);
        
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();
    }
    
    drawStar(color = '#FFD700') {
        this.ctx.fillStyle = color;
        this.ctx.strokeStyle = this.darkenColor(color, 0.2);
        this.ctx.lineWidth = 2;
        
        const spikes = 5;
        const outerRadius = 15;
        const innerRadius = 7;
        
        this.ctx.beginPath();
        
        for (let i = 0; i < spikes * 2; i++) {
            const angle = (i * Math.PI) / spikes;
            const radius = i % 2 === 0 ? outerRadius : innerRadius;
            const x = Math.cos(angle - Math.PI / 2) * radius;
            const y = Math.sin(angle - Math.PI / 2) * radius;
            
            if (i === 0) {
                this.ctx.moveTo(x, y);
            } else {
                this.ctx.lineTo(x, y);
            }
        }
        
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();
    }
    
    // サウンドエフェクトのプレースホルダー関数
    playStartSound() {
        // ポップで軽快な開始音
        console.log('🎵 ゲーム開始音: キラキラ〜♪');
        // 実際の実装では Web Audio API や HTML5 Audio を使用
    }
    
    playSparkleSound() {
        // ライン消去時のキラキラ効果音
        console.log('✨ キラキラ効果音: ピロリン♪');
        // 実際の実装では複数の音を重ねて豪華な効果音を作成
    }
    
    playMoveSound() {
        // ブロック移動音
        console.log('🎶 移動音: ポコッ♪');
    }
    
    playRotateSound() {
        // ブロック回転音
        console.log('🎵 回転音: クルッ♪');
    }
}

// ゲームを開始
document.addEventListener('DOMContentLoaded', () => {
    new TetrisGame();
});
