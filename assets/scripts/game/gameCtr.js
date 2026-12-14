const LEVEL_COUNT = require('LevelCount');
const Rules = require('LevelRules');
const Stars = require('LevelStars');
const RewardedRevive = require('RewardedRevive');

// 道具类型
window.GameStageType = cc.Enum({
    stage_0_space:"0",//空白
    stage_1_box:"1",//方块数字
    stage_2_double_box:"2",//2倍方块数字
    stage_3_box_left_down:"3",//左下三角数字
    stage_4_box_right_down:"4",//右下三角数字
    stage_5_box_right_up:"5",//右上三角数字
    stage_6_box_left_up:"6",//左上三角数字
    stage_7_line_hor:"7",//横向射线道具
    stage_8_line_ver:"8",//竖向射线道具
    stage_9_line_bomb:"9",
    stage_11_box_type1:"11",//固定可打击砖块    可打击，但不会下降
    stage_12_box_type2:"12",//合状态固定砖块    固定砖块，不会下降
    stage_13_box_type3:"13",//开状态固定砖块    固定砖块，不会下降，打击无效
    stage_16_box_type4:"16",//可下降合砖块
    stage_17_box_type5:"17",//可下降闭砖块
    stage_20_box_type6:"20",//固定砖块          固定砖块，不会下降，不可打击
    stage_21_ball_add1:"21",//加1道具
    stage_24_ball_fensan:"24",//分散道具

    stage_100_ani_line_hor:"stage_horlineAni",//
    stage_100_ani_line_ver:"stage_verlineAni",//
    stage_100_ani_line_bomb:"stage_bomblineAni",//
});

cc.Class({
    extends: cc.Component,
    properties: {
        // 所有boll是否均落下
        bollDown: false,
        // 是否开始游戏
        isBegin: false,
        // 是否在游戏中
        isActivity: false,
        // 第一个boll是否触底
        isFirstBoll: false,
        // 第一个触底的boll X坐标
        firstBollPositionX: 0,
        tempFrstBollPositionX: 0,
        // 所有小球计数
        allBolls: 0,
        // 所有触底小球计数
        tampBolls: 0,
        addBolls: 0,
        ballPositonY:-302,
        topBoxY:380,
        boxWidth:58,
        boxHeight:58,

        // 标记第一个触底boll的boll
        indexBoll: {
            default: null,
            type: cc.Sprite,
        },

        bollPrefab: {
            default: null,
            type: cc.Prefab,
        },

        //配置道具预制 三角形 正方形，生生命球等等
        gameStagePrefabs: {
            default: [],
            type: cc.Prefab,
        },

        //横竖射线动画
        lineBoxAni: {
            default:[],
            type: cc.Prefab,
        },
        
        // 地面
        ground: {
            default: null,
            type: cc.Node
        },

        //游戏结束
        gameOverNode: {
            default: null,
            type: cc.Node
        },

        //游戏暂停
        gamePauseNode: {
            default: null,
            type: cc.Node
        },

        // 轨迹条
        ballLink: {
            default: null,
            type: cc.Sprite,
        },

        //关卡
        levelLabel: {
            default: null,
            type: cc.Label,
        },

        //球总数
        allBollsLabel: {
            default: null,
            type: cc.Label,
        },

        //配置的当前关卡的道具数量数组
        numArray:[],
        //配置的当前关卡的道具类型数组
        typeArray:[],
        startNum:0,
        tutorialNode: null,
    },

    // All entries to a level (including retry and automatic advance) start equally.
    cleanGame(){
        this.unschedule(this.bollStartRun);
        this.isBegin = false;
        this.isActivity = false;
        this.bollDown = false;
        this.isFirstBoll = false;
        this.aiming = false;
        this.allBolls = Rules.START_BALLS;
        this.tampBolls = 0;
        this.addBolls = 0;
        this.firedRounds = 0;
        this.roundAssisted = false;
        this.bottomFailure = false;
        this.revivePending = null;
        this.firstBollPositionX = 0;
        this.tempFrstBollPositionX = 0;
        this.allBollsLabel.enabled = true;
        this.allBollsLabel.getComponent(cc.Label).string = 'x ' + this.allBolls;
        this.allBollsLabel.node.x = 40;
        this.indexBoll.node.setPosition(cc.v2(0, this.ballPositonY));
        this.indexBoll.enabled = true;
        this.ballLink.enabled = false;
        this.ballLink.node.setPosition(cc.v2(0, this.ballPositonY));
        this.ground.getComponent('groundSprite').isTouchBoll = false;
        for (const node of this.node.children.slice()) {
            if (Rules.isBoardObject(node.name) || (node.name === 'bollSprite' && node !== this.indexBoll.node)) {
                this.removeBoardNode(node);
            }
        }
    },

    removeBoardNode(node) {
        if (!cc.isValid(node, true)) return;
        node.removeFromParent();
        node.destroy();
    },

    analysisMapData(mapdataArray){
        const types = [];
        const numbers = [];
        let rows = types;
        for (const line of mapdataArray) {
            if (line.includes('type=Tile Layer 2')) rows = numbers;
            else if (/^\s*\d/.test(line)) rows.push(line.match(/\d+/g));
        }
        if (!types.length || types.length !== numbers.length ||
            types.some((row, i) => row.length !== 11 || numbers[i].length !== 11 ||
                row.some(type => type !== '0' && !this.gameStagePrefabs[type]))) {
            return false;
        }
        this.typeArray = types;
        this.numArray = numbers;
        this.startNum = types.length;
        this.isBegin = true;
        // The old layout inserted eleven real rows after an empty sentinel.
        for (let i = 0; i < 11 && this.startNum > 0; i++) {
            this.boxDownMove(true);
            this.spawnNextRow();
        }
        return true;
    },

    spawnNextRow() {
        if (this.startNum <= 0) return;
        const index = --this.startNum;
        this.createCellBall(this.typeArray[index], this.numArray[index]);
    },

    // 生成关卡的一层
    createCellBall(cellTypeArray,cellNumArray){
        for (var i = 0; i < 11; i++) {
            try {
                let stageType = cellTypeArray[i];
                if (!this.gameStagePrefabs[stageType]) {
                    continue;
                }
                var stageNode = cc.instantiate(this.gameStagePrefabs[stageType]);
                stageNode.setPosition(i * this.boxWidth - 320 + this.boxWidth / 2, this.topBoxY);
                let buttonCtrl = stageNode.getComponent("box");
                if (buttonCtrl) {
                    buttonCtrl.boxtag = parseInt(stageType);
                    buttonCtrl.applyButtonStyle();
                }
                this.node.addChild(stageNode);
                if (stageType == window.GameStageType.stage_7_line_hor || stageType == window.GameStageType.stage_8_line_ver || stageType == window.GameStageType.stage_9_line_bomb ) {
                    this.createStageLine(i,stageType);                    
                }
                let scoreLabel = stageNode.getChildByName("scoreLabel");
                if ( scoreLabel){
                    scoreLabel.getComponent(cc.Label).string = cellNumArray[i];
                }
            } catch (error) {
                
            }
        }
    },

    // Resolve one shot once: drop, detect failure, add one row, then check for a clear.
    boxDownMove: function (gameInit) {   
        if (!this.isBegin) return;
        this.bollDown = false;
        let hitBottom = false;
        for (const node of this.node.children.slice()) {
            if (!cc.isValid(node, true)) continue;
            const name = node.name;
            if (Rules.fallsAfterShot(name) || (gameInit && Rules.isFixedObstacle(name))) {
                if (node.y <= this.topBoxY) node.y -= this.boxHeight;
                if (!gameInit && node.y <= this.ballPositonY) {
                    if (Rules.isFallingButton(name)) hitBottom = true;
                    else this.removeBoardNode(node);
                }
            }
            if (!gameInit && (name === '16' || name === '17')) {
                const cover = node.getChildByName('imgclose');
                if (cover) cover.active = !cover.active;
            }
        }
        if (gameInit) return;
        if (hitBottom) {
            this.showGameOver('A button crossed the line — level failed', 'Shots: ' + this.firedRounds, true);
            return;
        }
        this.finishRoundAfterDrop();
    },

    finishRoundAfterDrop() {
        this.spawnNextRow();
        if (this.startNum <= 0 && !this.node.children.some(node => cc.isValid(node, true) && Rules.isFallingButton(node.name))) {
            this.clearLevel();
        }
    },

    onLoad () {
        // 开启物理
        cc.director.getPhysicsManager().enabled = true;
        // 开启碰撞
        cc.director.getCollisionManager().enabled = true;

        this.ground.getComponent('groundSprite').game = this;
        this.createRulesDisplay();
        this.readLevelConfig();
        this.showTutorialIfNeeded();

        this.node.on(cc.Node.EventType.TOUCH_START, function(event){
            this.touchStart(event);
        }.bind(this), this);

        this.node.on(cc.Node.EventType.TOUCH_MOVE, function(event){
            this.touchMove(event);            
        }.bind(this), this);

        this.node.on(cc.Node.EventType.TOUCH_END, this.touchEnd, this);
        this.node.on(cc.Node.EventType.TOUCH_CANCEL, this.touchCancel, this);
    },

    //读取关卡配置
    readLevelConfig(){
        const level = Number(window.gameLevel);
        const request = this.loadRequest = (this.loadRequest || 0) + 1;
        this.mapLoading = true;
        this.cleanGame();
        this.levelLabel.getComponent(cc.Label).string = 'Level ' + level;
        this.updateRoundLabel();
        cc.loader.loadRes('map/mapdata' + level, (err, map) => {
            if (this.loadRequest !== request || !cc.isValid(this.node, true)) return;
            this.mapLoading = false;
            const text = typeof map === 'string' ? map : map && map.text;
            if (err || typeof text !== 'string' || !this.analysisMapData(text.split('\n'))) {
                console.error('Failed to load level data', level, err);
                this.showGameOver('Could not load level', 'Retry or return to level select');
            }
        });
    },

    clearLevel() {
        this.isBegin = false;
        const level = Number(window.gameLevel);
        const result = Stars.recordClear(cc.sys.localStorage, level, this.firedRounds, this.roundAssisted);
        console.log('[level-clear] level=' + level + ' rounds=' + this.firedRounds +
            ' assisted=' + this.roundAssisted + ' stars=' + result.stars);
        cc.audioManager.playGameWinEffect();
        if (level >= LEVEL_COUNT) {
            cc.director.loadScene('hall');
            return;
        }
        const text = 'Level ' + level + ' cleared · ' + this.firedRounds + ' shots · ' + result.stars + ' stars' +
            (result.saved ? '' : ' (not saved)');
        if (this.clearLabel) {
            this.clearLabel.string = text;
            this.scheduleOnce(() => {
                if (this.clearLabel.string === text) this.clearLabel.string = '';
            }, 3);
        }
        window.gameLevel = level + 1;
        this.readLevelConfig();
    },

    createRulesDisplay() {
        const line = new cc.Node('dangerLine');
        this.node.addChild(line, 1);
        const graphics = line.addComponent(cc.Graphics);
        graphics.fillColor = cc.color(182, 62, 55, 190);
        for (let x = -312; x < 312; x += 24) graphics.rect(x, this.ballPositonY - 2, 14, 4);
        graphics.fill();
        this.roundLabel = this.makeText(this.node, 'roundLabel', '', 0, 525, 26, cc.color(255, 245, 232));
        this.clearLabel = this.makeText(this.node, 'clearLabel', '', 0, 435, 24, cc.color(106, 49, 42));
    },

    updateRoundLabel() {
        if (!this.roundLabel) return;
        const goals = Stars.roundTargets(Number(window.gameLevel));
        const suffix = this.roundAssisted ? ' · Revived run: 1 star max' :
            goals ? ' · 3★≤' + goals.three + ' / 2★≤' + goals.two : '';
        this.roundLabel.string = 'Shots: ' + this.firedRounds + suffix;
    },

    makeText(parent, name, text, x, y, fontSize, color) {
        const node = new cc.Node(name);
        parent.addChild(node, 2);
        node.setPosition(x, y);
        node.color = color;
        const label = node.addComponent(cc.Label);
        label.string = text;
        label.fontSize = fontSize;
        label.lineHeight = fontSize + 6;
        return label;
    },

    //生成消灭一条线的道具
    createStageLine(i,stagelineType){
        if (stagelineType == window.GameStageType.stage_7_line_hor) {
            stagelineType = 0;
        }else if (stagelineType == window.GameStageType.stage_8_line_ver) {
            stagelineType = 1;
        }else {
            return;
        }
        var lineani = cc.instantiate(this.lineBoxAni[stagelineType]);
        let lineAniX = 0;
        let lineAniY = 0;
        if (stagelineType == 0) {   //横线
            lineAniX = 0;
            lineAniY = this.topBoxY;
        }else if(stagelineType == 1){
            lineAniX = i * this.boxWidth - 320 + this.boxWidth / 2;
            lineAniY = 80;
        }
        lineani.x = lineAniX;
        lineani.y = lineAniY;
        //线的动画
        this.node.addChild(lineani);
    },

    //分散射线道具  随机 45,90,135度反射
    randomLine(node,ballNode){
        if (node.name == window.GameStageType.stage_24_ball_fensan) {
            let randomDirection = this.randomFrom(0,2);
            randomDirection = 2
            let xVelocityOld = ballNode.body.linearVelocity.x;
            let yVelocityOld = ballNode.body.linearVelocity.y;
            if (xVelocityOld<0 ) {
                xVelocityOld = -xVelocityOld;
            }
            if (yVelocityOld<0 ) {
                yVelocityOld = -yVelocityOld;
            }
            let newVelocity = xVelocityOld + yVelocityOld;
            let xVelocity = 0;
            let yVelocity = 0;
            if (randomDirection == 0) {
                xVelocity = -newVelocity/2;
                yVelocity = newVelocity/2;
            }else if (randomDirection == 1) {
                xVelocity = 0;
                yVelocity = newVelocity;
            }else if (randomDirection == 2) {
                xVelocity = newVelocity/2;
                yVelocity = newVelocity/2;
            }
            ballNode.body.linearVelocity = cc.v2(xVelocity,yVelocity);
        }
    },

    //播放横竖射线的动画
    playLineAni(node,ballNode){
        this.randomLine(node,ballNode);
        if (node.name != window.GameStageType.stage_7_line_hor && node.name != window.GameStageType.stage_8_line_ver && node.name != window.GameStageType.stage_9_line_bomb) {
            return;
        }
        let anitype = "";
        if (node.name == window.GameStageType.stage_7_line_hor) {
            anitype = window.GameStageType.stage_100_ani_line_hor;
        }else if (node.name == window.GameStageType.stage_8_line_ver) {
            anitype = window.GameStageType.stage_100_ani_line_ver;
        }else if (node.name == window.GameStageType.stage_9_line_bomb) {
            anitype = window.GameStageType.stage_100_ani_line_bomb;
        }
        let childrenNode = this.node.children;
        for (var i = 0; i < childrenNode.length; i++) {
            let childnode = childrenNode[i];
            if (!cc.isValid(childnode, true)) continue;
            if (childnode.y == node.y && childnode.name == anitype) {//横线
                let lineBoxAnictrl = childnode.getComponent("lineBoxAni");
                lineBoxAnictrl.runAnimation();
            }else if (childnode.x == node.x && childnode.name == anitype) {//竖线
                let lineBoxAnictrl = childnode.getComponent("lineBoxAni");
                lineBoxAnictrl.runAnimation();
            }

            const damageable = Rules.isFallingButton(childnode.name) ||
                (Rules.isFixedObstacle(childnode.name) && childnode.name !== '20');
            if (!damageable) continue;
            if (childnode.y == node.y && anitype == window.GameStageType.stage_100_ani_line_hor) {
                this.reduceOneBox(childnode);
            }
            if (childnode.x == node.x && anitype == window.GameStageType.stage_100_ani_line_ver) {
                this.reduceOneBox(childnode);
            }
            if (childnode.y == node.y && anitype == window.GameStageType.stage_100_ani_line_bomb) {
                this.reduceBox(childnode);
            }
        }
    },

    //碰撞 减少砖块的一个数字
    reduceOneBox(node){
        var scoreLabel = node.getChildByName("scoreLabel");
        if (!scoreLabel) {
            return;
        }
        var label = scoreLabel.getComponent(cc.Label);
        var labelValue =  parseInt(label.string);
        // 判断label数值是否为1
        if (labelValue == 1) {
            node.destroy();
        } else {
            label.string = (--labelValue).toString();
        }
        var colorArr = this.hslToRgb(labelValue * 0.025, 0.5, 0.5);
        // otherCollider.node.getChildByName("boxBgView").setColor(cc.color(colorArr[0], colorArr[1], colorArr[2]));
    },

    //移除这个砖块
    reduceBox(node){
        if (!cc.isValid(node, true)) {
            return;
        }
        node.destroy();
    },

    //触碰开始
    touchStart: function (event) {
        if (this.inputBlocked() || this.isActivity || this.aiming) return;
        this.aiming = true;
        this.aimingTouch = event.getID ? event.getID() : null;
        this.ballLink.node.setPosition(cc.v2(this.firstBollPositionX, this.ballPositonY));
        if (this.isActivity == false) {
            this.updateAim(event);
        }
    },

    //触碰移动
    touchMove: function(event) {
        if (this.inputBlocked() || !this.ownsAim(event)) return;
        if (this.isActivity == false) {
            this.updateAim(event);
        }
    },

    //触碰结束
    touchEnd: function (event) {
        if (this.inputBlocked() || !this.ownsAim(event)) return;
        this.aiming = false;
        if (this.isActivity == false) {
            this.ballLink.enabled = false;
            this.allBollsLabel.enabled = false;
            this.tempFrstBollPositionX = this.firstBollPositionX;
            this.schedule(this.bollStartRun, 0.1, this.allBolls - 1);
            this.isFirstBoll = false;
            this.indexBoll.enabled = false;
            this.isActivity = true;
            this.firedRounds++;
            this.updateRoundLabel();
        }
    },

    ownsAim(event) {
        return this.aiming && (event.getID ? event.getID() : null) === this.aimingTouch;
    },

    touchCancel(event) {
        if (!this.ownsAim(event)) return;
        this.aiming = false;
        this.ballLink.enabled = false;
    },

    //小球开始 运动，射出
    bollStartRun(){
        var boll = cc.instantiate(this.bollPrefab);
        this.node.addChild(boll);
        boll.game = this;
        boll.setPosition(cc.v2(this.tempFrstBollPositionX, this.ballPositonY));
        var boxRigidBody = boll.getComponent(cc.RigidBody);
        var angle = -this.ballLink.node.rotation - 270;
        var toX = Math.cos(angle * 0.017453293) * 200;
        var toY = Math.sin(angle * 0.017453293) * 200;
        boxRigidBody.linearVelocity = cc.v2(toX * 15, toY * 15);
    },

    //显示提示的那个直线
    showTishiLine(){
        this.ballLink.enabled = true;
    },

    update (dt) {
        if (!this.isBegin || this.mapLoading || this.paused || this.tutorialNode || this.gameOverNode.active) return;
        if (this.bollDown == true) {
            this.boxDownMove();
            if (!this.isBegin || this.mapLoading) return;
        }
        
        if(this.isFirstBoll == true) {
            this.indexBoll.enabled = true;
            this.indexBoll.node.setPosition(cc.v2(this.firstBollPositionX, this.ballPositonY));
        }
    },

    showGameOver(reason, detail, bottomFailure = false) {
        this.isBegin = false;
        this.bottomFailure = bottomFailure;
        this.ballLink.enabled = false;
        if (!this.failTitle) this.createFailurePanel();
        this.failTitle.string = reason;
        this.failDetail.string = detail;
        this.updateReviveButton();
        this.gameOverNode.active = true;
        cc.audioManager.playGameFailEffect();
    },

    createFailurePanel() {
        const root = this.gameOverNode;
        root.children.forEach(node => { node.active = false; });
        const size = this.node.getContentSize();
        root.setContentSize(size);
        root.addComponent(cc.BlockInputEvents);
        const bg = root.addComponent(cc.Graphics);
        bg.fillColor = cc.color(47, 26, 24, 165);
        bg.rect(-size.width / 2, -size.height / 2, size.width, size.height);
        bg.fill();
        bg.fillColor = cc.color(255, 246, 233);
        bg.roundRect(-260, -208, 520, 416, 26);
        bg.fill();
        this.failTitle = this.makeText(root, 'reason', '', 0, 130, 38, cc.color(108, 45, 42));
        this.failDetail = this.makeText(root, 'detail', '', 0, 64, 29, cc.color(93, 56, 50));
        this.reviveButton = this.makeFailureButton(root, 'revive', 'Watch video to revive · 1 star max', -13, true, this.clickBtnRevive);
        this.retryButton = this.makeFailureButton(root, 'retry', 'Try again', -39, false, this.clickBtnRestart);
        this.backButton = this.makeFailureButton(root, 'back', 'Level select', -127, false, this.clickBtnBack);
    },

    makeFailureButton(parent, name, text, y, primary, handler) {
        const node = new cc.Node(name);
        parent.addChild(node, 2);
        node.setPosition(0, y);
        node.setContentSize(330, 68);
        const bg = node.addComponent(cc.Graphics);
        bg.fillColor = primary ? cc.color(120, 67, 57) : cc.color(237, 216, 196);
        bg.roundRect(-165, -34, 330, 68, 14);
        bg.fill();
        const label = this.makeText(node, 'label', text, 0, 0, 28, primary ? cc.Color.WHITE : cc.color(85, 47, 43));
        node.on(cc.Node.EventType.TOUCH_END, event => {
            event.stopPropagation();
            handler.call(this);
        });
        return { node, label };
    },

    updateReviveButton() {
        const offer = this.bottomFailure && !this.roundAssisted && RewardedRevive.canOffer();
        this.reviveButton.node.active = offer;
        this.reviveButton.label.string = this.revivePending ? 'Opening video…' : 'Watch video to revive · 1 star max';
        this.retryButton.node.y = offer ? -88 : -39;
        this.backButton.node.y = offer ? -163 : -127;
    },

    clickBtnRevive() {
        if (!this.gameOverNode.active || !this.bottomFailure || this.roundAssisted ||
            this.revivePending || !RewardedRevive.canOffer()) return Promise.resolve();
        const attempt = this.loadRequest;
        const ticket = this.revivePending = {};
        this.updateReviveButton();
        return RewardedRevive.request().then(status => {
            if (!cc.isValid(this.node, true) || this.loadRequest !== attempt ||
                this.revivePending !== ticket || !this.gameOverNode.active) return;
            this.revivePending = null;
            this.updateReviveButton();
            if (status !== 'complete') {
                this.failDetail.string = status === 'skipped' ? 'Video not finished — not revived' : 'Video unavailable — retry is free';
                return;
            }
            const fallen = this.node.children.filter(node => cc.isValid(node, true) &&
                Rules.isFallingButton(node.name) && node.y <= this.ballPositonY);
            // The failed turn already dropped the board. Resume it without dropping twice.
            if (!fallen.length) {
                this.failDetail.string = 'This run has expired — try again';
                return;
            }
            for (const node of fallen) this.removeBoardNode(node);
            this.roundAssisted = true;
            this.bottomFailure = false;
            this.gameOverNode.active = false;
            this.isBegin = true;
            this.updateRoundLabel();
            this.finishRoundAfterDrop();
        });
    },

    showGamePause(){
        if (this.mapLoading || this.gameOverNode.active || this.tutorialNode) return;
        this.setPaused(true);
        if (!this.gamePauseNode.getChildByName('gameTitle')) {
            var titleNode = new cc.Node('gameTitle');
            var titleLabel = titleNode.addComponent(cc.Label);
            titleLabel.string = 'Button Pop';
            titleLabel.fontSize = 40;
            titleLabel.lineHeight = 48;
            titleNode.color = new cc.Color(255, 239, 211);
            this.gamePauseNode.addChild(titleNode);
            titleNode.setPosition(0, 250);
        }
        this.gamePauseNode.active = true;
    },

    clickBtnContinue(){
        this.gamePauseNode.active = false;
        this.setPaused(false);
    },

    clickBtnRestart(){
        this.setPaused(false);
        this.gameOverNode.active = false;
        this.gamePauseNode.active = false;
        if (this.clearLabel) this.clearLabel.string = '';
        this.readLevelConfig();
    },

    clickBtnBack(){
        this.loadRequest = (this.loadRequest || 0) + 1;
        this.mapLoading = true;
        this.setPaused(false);
        this.unschedule(this.bollStartRun);
        cc.director.loadScene('hall');
    },

    inputBlocked(){
        return !this.isBegin || this.mapLoading || this.bollDown || this.paused || this.tutorialNode ||
            this.gamePauseNode.active || this.gameOverNode.active;
    },

    updateAim(event){
        var point = this.node.convertToNodeSpaceAR(event.getLocation());
        var angle = Math.atan2(Math.max(40, point.y - this.ballPositonY), point.x - this.firstBollPositionX) * 180 / Math.PI;
        angle = Math.max(10, Math.min(170, angle));
        this.ballLink.node.setRotation(450 - angle);
        this.ballLink.enabled = true;
    },

    setPaused(value){
        this.paused = value;
        this.aiming = false;
        this.ballLink.enabled = false;
        cc.director.getPhysicsManager().enabled = !value;
        var scheduler = cc.director.getScheduler();
        if (value) scheduler.pauseTarget(this);
        else scheduler.resumeTarget(this);
    },

    showTutorialIfNeeded(){
        try {
            if (cc.sys.localStorage.getItem('niukou_rules_tutorial_v2') === '1') return;
        } catch (_) {}

        var size = this.node.getContentSize();
        var overlay = new cc.Node('tutorialOverlay');
        overlay.setContentSize(size);
        this.node.addChild(overlay, 1000);
        overlay.addComponent(cc.BlockInputEvents);

        var backdrop = overlay.addComponent(cc.Graphics);
        backdrop.fillColor = cc.color(47, 26, 24, 150);
        backdrop.rect(-size.width / 2, -size.height / 2, size.width, size.height);
        backdrop.fill();

        var panel = new cc.Node('tutorialPanel');
        panel.y = 78;
        overlay.addChild(panel);

        var panelWidth = Math.min(544, size.width - 48);
        var panelHeight = 464;
        var buttonWidth = 324;
        var buttonHeight = 76;
        var buttonY = -155;
        var panelGraphic = panel.addComponent(cc.Graphics);
        panelGraphic.fillColor = cc.color(255, 246, 233);
        panelGraphic.roundRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight, 28);
        panelGraphic.fill();
        panelGraphic.fillColor = cc.color(104, 60, 54);
        panelGraphic.roundRect(-buttonWidth / 2, buttonY - buttonHeight / 2, buttonWidth, buttonHeight, 20);
        panelGraphic.fill();

        function addLabel(parent, name, message, y, fontSize, lineHeight, color) {
            var node = new cc.Node(name);
            node.y = y;
            node.color = color;
            parent.addChild(node);
            var label = node.addComponent(cc.Label);
            label.string = message;
            label.fontSize = fontSize;
            label.lineHeight = lineHeight;
            label.horizontalAlign = cc.Label.HorizontalAlign.CENTER;
        }

        var textColor = cc.color(74, 42, 38);
        addLabel(panel, 'tutorialTitle', 'How to play', 162, 42, 54, textColor);
        addLabel(panel, 'tutorialInstructions',
            ['Drag to aim, release to shoot',
                'One volley counts as one shot',
                'Hit numbers to clear buttons',
                'A numbered button crossing the red line ends the run',
                'Bonus items vanish at the bottom'].join('\n'),
            18, 34, 46, textColor);

        var startButton = new cc.Node('tutorialStartButton');
        startButton.setContentSize(buttonWidth, buttonHeight);
        startButton.y = buttonY;
        panel.addChild(startButton);
        addLabel(startButton, 'tutorialStartLabel', 'Start', 0, 34, 44, cc.Color.WHITE);
        startButton.on(cc.Node.EventType.TOUCH_END, function(event){
            event.stopPropagation();
            this.dismissTutorial();
        }, this);

        this.tutorialNode = overlay;
    },

    dismissTutorial(){
        if (!this.tutorialNode) return;
        this.tutorialNode.destroy();
        this.tutorialNode = null;
        try {
            cc.sys.localStorage.setItem('niukou_rules_tutorial_v2', '1');
        } catch (_) {}
    },

    hslToRgb: function (h, s, l) {
        var r, g, b;
        if(s == 0) {
            r = g = b = l; // achromatic
        } else {
            var hue2rgb = function hue2rgb(p, q, t) {
                if(t < 0) t += 1;
                if(t > 1) t -= 1;
                if(t < 1/6) return p + (q - p) * 6 * t;
                if(t < 1/2) return q;
                if(t < 2/3) return p + (q - p) * (2/3 - t) * 6;
                return p;
            }
            var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            var p = 2 * l - q;
            r = hue2rgb(p, q, h + 1/3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1/3);
        }
        return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
    },

    //随机 [lowerValue,upperValue]
    randomFrom:function(lowerValue,upperValue)
    {
        return Math.floor(Math.random() * (upperValue - lowerValue + 1) + lowerValue);
    },
});
