document.addEventListener('DOMContentLoaded', () => {
    // 获取DOM元素
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const scoreElement = document.getElementById('score');
    const highScoreElement = document.getElementById('highScore');
    const startBtn = document.getElementById('startBtn');
    const pauseBtn = document.getElementById('pauseBtn');
    const restartBtn = document.getElementById('restartBtn');
    const soundBtn = document.getElementById('soundBtn');
    const speedSlider = document.getElementById('speedSlider');
    const speedValue = document.getElementById('speedValue');

    // 游戏配置
    const gridSize = 20;
    const tileCount = canvas.width / gridSize;
    let speed = parseInt(speedSlider.value);

    // 游戏状态
    let gameRunning = false;
    let gamePaused = false;
    let gameOver = false;
    let score = 0;
    let highScore = localStorage.getItem('snakeHighScore') || 0;

    // 初始化蛇
    let snake = [
        { x: 10, y: 10 }
    ];
    let velocityX = 0;
    let velocityY = 0;
    let nextVelocityX = 0;
    let nextVelocityY = 0;

    // 初始化食物
    let food = generateFood();

    // 更新高分显示
    highScoreElement.textContent = highScore;

    // 游戏循环
    let gameInterval;

    // 按钮事件监听
    startBtn.addEventListener('click', startGame);
    pauseBtn.addEventListener('click', togglePause);
    restartBtn.addEventListener('click', restartGame);
    soundBtn.addEventListener('click', toggleSound);
    
    // 速度滑块事件监听
    speedSlider.addEventListener('input', function() {
        speed = parseInt(this.value);
        speedValue.textContent = speed;
        
        // 如果游戏正在运行，更新游戏速度
        if (gameRunning && !gamePaused) {
            clearInterval(gameInterval);
            gameInterval = setInterval(gameLoop, 1000 / speed);
        }
    });
    
    // 切换音效
    function toggleSound() {
        const soundEnabled = SoundManager.toggle();
        soundBtn.textContent = `音效: ${soundEnabled ? '开' : '关'}`;
    }

    // 键盘事件监听
    document.addEventListener('keydown', changeDirection);

    // 触摸屏幕滑动控制（移动设备支持）
    let touchStartX, touchStartY;
    canvas.addEventListener('touchstart', function(e) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        e.preventDefault();
    }, false);

    canvas.addEventListener('touchmove', function(e) {
        if (!touchStartX || !touchStartY) return;

        let touchEndX = e.touches[0].clientX;
        let touchEndY = e.touches[0].clientY;

        let dx = touchEndX - touchStartX;
        let dy = touchEndY - touchStartY;

        // 判断滑动方向
        if (Math.abs(dx) > Math.abs(dy)) {
            // 水平滑动
            if (dx > 0 && velocityX !== -1) {
                nextVelocityX = 1;
                nextVelocityY = 0;
            } else if (dx < 0 && velocityX !== 1) {
                nextVelocityX = -1;
                nextVelocityY = 0;
            }
        } else {
            // 垂直滑动
            if (dy > 0 && velocityY !== -1) {
                nextVelocityX = 0;
                nextVelocityY = 1;
            } else if (dy < 0 && velocityY !== 1) {
                nextVelocityX = 0;
                nextVelocityY = -1;
            }
        }

        touchStartX = null;
        touchStartY = null;
        e.preventDefault();
    }, false);

    // 开始游戏
    function startGame() {
        if (gameRunning && !gamePaused) return;
        
        if (gameOver) {
            resetGame();
        }

        gameRunning = true;
        gamePaused = false;
        gameOver = false;

        // 设置按钮状态
        startBtn.disabled = true;
        pauseBtn.disabled = false;
        restartBtn.disabled = false;

        // 启动游戏循环
        gameInterval = setInterval(gameLoop, 1000 / speed);
    }

    // 暂停/继续游戏
    function togglePause() {
        if (!gameRunning) return;

        if (gamePaused) {
            // 继续游戏
            gamePaused = false;
            pauseBtn.textContent = '暂停';
            gameInterval = setInterval(gameLoop, 1000 / speed);
        } else {
            // 暂停游戏
            gamePaused = true;
            pauseBtn.textContent = '继续';
            clearInterval(gameInterval);
        }
    }

    // 重新开始游戏
    function restartGame() {
        clearInterval(gameInterval);
        resetGame();
        startGame();
    }

    // 重置游戏状态
    function resetGame() {
        snake = [{ x: 10, y: 10 }];
        velocityX = 0;
        velocityY = 0;
        nextVelocityX = 0;
        nextVelocityY = 0;
        score = 0;
        scoreElement.textContent = score;
        food = generateFood();
        gameOver = false;
        gamePaused = false;
        pauseBtn.textContent = '暂停';
    }

    // 游戏主循环
    function gameLoop() {
        if (gameOver) {
            clearInterval(gameInterval);
            return;
        }

        // 更新蛇的方向
        velocityX = nextVelocityX;
        velocityY = nextVelocityY;

        // 如果蛇没有移动，不更新
        if (velocityX === 0 && velocityY === 0) return;

        // 清空画布
        ctx.fillStyle = '#222';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 绘制食物
        drawFood();

        // 移动蛇
        moveSnake();

        // 检查碰撞
        if (checkCollision()) {
            gameOver = true;
            gameRunning = false;
            startBtn.disabled = false;
            pauseBtn.disabled = true;
            SoundManager.play('gameOver');
            drawGameOver();
            return;
        }

        // 检查是否吃到食物
        checkFood();

        // 绘制蛇
        drawSnake();
    }

    // 改变蛇的方向
    function changeDirection(event) {
        const key = event.key;
        let directionChanged = false;

        // 防止蛇反向移动（例如，向右移动时不能直接向左移动）
        if ((key === 'ArrowUp' || key === 'w' || key === 'W') && velocityY !== 1) {
            nextVelocityX = 0;
            nextVelocityY = -1;
            directionChanged = true;
        } else if ((key === 'ArrowDown' || key === 's' || key === 'S') && velocityY !== -1) {
            nextVelocityX = 0;
            nextVelocityY = 1;
            directionChanged = true;
        } else if ((key === 'ArrowLeft' || key === 'a' || key === 'A') && velocityX !== 1) {
            nextVelocityX = -1;
            nextVelocityY = 0;
            directionChanged = true;
        } else if ((key === 'ArrowRight' || key === 'd' || key === 'D') && velocityX !== -1) {
            nextVelocityX = 1;
            nextVelocityY = 0;
            directionChanged = true;
        }
        
        // 播放移动音效
        if (directionChanged) {
            SoundManager.play('move');
        }

        // 如果游戏未开始且按下方向键，则自动开始游戏
        if (!gameRunning && (key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight' ||
            key === 'w' || key === 'W' || key === 's' || key === 'S' || key === 'a' || key === 'A' || key === 'd' || key === 'D')) {
            startGame();
        }
    }

    // 移动蛇
    function moveSnake() {
        // 创建新的头部
        const head = {
            x: snake[0].x + velocityX,
            y: snake[0].y + velocityY
        };

        // 将新头部添加到蛇的前面
        snake.unshift(head);

        // 如果没有吃到食物，移除尾部；否则保留尾部，蛇会变长
        if (head.x === food.x && head.y === food.y) {
            // 吃到食物，不移除尾部
            // 生成新的食物
            food = generateFood();
            // 增加分数
            updateScore();
        } else {
            // 没吃到食物，移除尾部
            snake.pop();
        }
    }

    // 检查碰撞
    function checkCollision() {
        const head = snake[0];

        // 检查是否撞墙
        if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
            return true;
        }

        // 检查是否撞到自己的身体
        for (let i = 1; i < snake.length; i++) {
            if (head.x === snake[i].x && head.y === snake[i].y) {
                return true;
            }
        }

        return false;
    }

    // 检查是否吃到食物
    function checkFood() {
        const head = snake[0];

        if (head.x === food.x && head.y === food.y) {
            // 生成新的食物
            food = generateFood();
            // 增加分数
            updateScore();
            // 播放吃食物音效
            SoundManager.play('eat');
            // 不再自动增加速度，由用户通过滑块控制
        }
    }

    // 生成食物
    function generateFood() {
        let newFood;
        let foodOnSnake;

        do {
            foodOnSnake = false;
            newFood = {
                x: Math.floor(Math.random() * tileCount),
                y: Math.floor(Math.random() * tileCount)
            };

            // 确保食物不会生成在蛇身上
            for (let i = 0; i < snake.length; i++) {
                if (newFood.x === snake[i].x && newFood.y === snake[i].y) {
                    foodOnSnake = true;
                    break;
                }
            }
        } while (foodOnSnake);

        return newFood;
    }

    // 更新分数
    function updateScore() {
        score++;
        scoreElement.textContent = score;

        // 更新最高分
        if (score > highScore) {
            highScore = score;
            highScoreElement.textContent = highScore;
            localStorage.setItem('snakeHighScore', highScore);
        }
    }

    // 绘制蛇
    function drawSnake() {
        snake.forEach((segment, index) => {
            // 蛇头和身体使用不同颜色
            if (index === 0) {
                ctx.fillStyle = '#4CAF50'; // 蛇头颜色
            } else {
                ctx.fillStyle = '#8BC34A'; // 蛇身颜色
            }

            ctx.fillRect(segment.x * gridSize, segment.y * gridSize, gridSize - 1, gridSize - 1);

            // 为蛇头添加眼睛
            if (index === 0) {
                ctx.fillStyle = '#000';
                // 根据移动方向绘制眼睛
                if (velocityX === 1) { // 向右
                    ctx.fillRect(segment.x * gridSize + gridSize - 5, segment.y * gridSize + 3, 2, 2);
                    ctx.fillRect(segment.x * gridSize + gridSize - 5, segment.y * gridSize + gridSize - 5, 2, 2);
                } else if (velocityX === -1) { // 向左
                    ctx.fillRect(segment.x * gridSize + 3, segment.y * gridSize + 3, 2, 2);
                    ctx.fillRect(segment.x * gridSize + 3, segment.y * gridSize + gridSize - 5, 2, 2);
                } else if (velocityY === -1) { // 向上
                    ctx.fillRect(segment.x * gridSize + 3, segment.y * gridSize + 3, 2, 2);
                    ctx.fillRect(segment.x * gridSize + gridSize - 5, segment.y * gridSize + 3, 2, 2);
                } else if (velocityY === 1) { // 向下
                    ctx.fillRect(segment.x * gridSize + 3, segment.y * gridSize + gridSize - 5, 2, 2);
                    ctx.fillRect(segment.x * gridSize + gridSize - 5, segment.y * gridSize + gridSize - 5, 2, 2);
                } else { // 默认（游戏开始前）
                    ctx.fillRect(segment.x * gridSize + gridSize - 5, segment.y * gridSize + 3, 2, 2);
                    ctx.fillRect(segment.x * gridSize + gridSize - 5, segment.y * gridSize + gridSize - 5, 2, 2);
                }
            }
        });
    }

    // 绘制食物
    function drawFood() {
        ctx.fillStyle = '#FF5722'; // 食物颜色
        ctx.beginPath();
        const centerX = food.x * gridSize + gridSize / 2;
        const centerY = food.y * gridSize + gridSize / 2;
        const radius = gridSize / 2 - 1;
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.fill();
    }

    // 绘制游戏结束信息
    function drawGameOver() {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.font = '30px Arial';
        ctx.fillStyle = '#FFF';
        ctx.textAlign = 'center';
        ctx.fillText('游戏结束!', canvas.width / 2, canvas.height / 2 - 30);

        ctx.font = '20px Arial';
        ctx.fillText(`最终得分: ${score}`, canvas.width / 2, canvas.height / 2 + 10);

        ctx.font = '16px Arial';
        ctx.fillText('点击"开始游戏"重新开始', canvas.width / 2, canvas.height / 2 + 40);
    }

    // 初始绘制
    function init() {
        ctx.fillStyle = '#222';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 绘制初始状态的蛇和食物
        drawSnake();
        drawFood();

        // 绘制开始提示
        ctx.font = '20px Arial';
        ctx.fillStyle = '#FFF';
        ctx.textAlign = 'center';
        ctx.fillText('按方向键或点击"开始游戏"', canvas.width / 2, canvas.height / 2);
    }

    // 初始化游戏
    init();
});