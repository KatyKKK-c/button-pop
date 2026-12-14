const LEVEL_COUNT = require('LevelCount');
const Stars = require('LevelStars');

cc.Class({
    extends: cc.Component,
    properties: {
        contentView:{
            default:null,
            type:cc.Node,
        },
        editView:{
            default:null,
            type:cc.Node,
        }
    },

    // LIFE-CYCLE CALLBACKS:

    onLoad () {
        const titleNode = new cc.Node("gameTitle");
        const title = titleNode.addComponent(cc.Label);
        title.string = "Button Pop";
        title.fontSize = 36;
        title.lineHeight = 44;
        titleNode.color = cc.color(255, 248, 238);
        this.node.addChild(titleNode);
        titleNode.setPosition(0, 450);

        if(!cc.game.audioManager){
            var AudioManager = require('AudioManager');
            cc.audioManager = new AudioManager();
        }
        
        const layout = this.contentView.getComponent(cc.Layout);
        layout.resizeMode = cc.Layout.ResizeMode.CONTAINER;
        const template = this.contentView.children[0];
        const brightStar = template.getChildByName('game_img_starenable').getComponent(cc.Sprite).spriteFrame;
        const dimStar = template.getChildByName('game_img_stardisable').getComponent(cc.Sprite).spriteFrame;
        while (this.contentView.childrenCount < LEVEL_COUNT) {
            const item = cc.instantiate(template);
            item.getComponent(cc.Button).clickEvents[0].target = this.node;
            this.contentView.addChild(item);
        }
        const results = Stars.readResults(cc.sys.localStorage);
        const childrenNode = this.contentView.children;
        for (let index = 0; index < childrenNode.length; index++) {
            const item = childrenNode[index];
            const level = index + 1;
            item.getChildByName("label").getComponent(cc.Label).string = level;
            const stars = Stars.getBest(results, level).stars;
            item.children.filter(node => /^game_img_star(?:enable|disable)$/.test(node.name))
                .sort((a, b) => a.x - b.x).forEach((node, position) => {
                    node.getComponent(cc.Sprite).spriteFrame = position < stars ? brightStar : dimStar;
                });
        }
        layout.updateLayout();
    },

    start () {

    },

    clickItem(e,a){
        let level = e.target.getChildByName("label").getComponent(cc.Label).string;
        console.log("level = "+level);
        window.gameLevel = Number(level);
        cc.director.loadScene('bounceGameAll');
        cc.audioManager.playClickEffect();
    },

    clickEnterLevel(){
        let str = this.editView.getComponent(cc.EditBox).string;
        try {
            let num = Number(str);
            if (Number.isInteger(num) && num > 0 && num <= LEVEL_COUNT) {
                window.gameLevel = num;
                cc.director.loadScene('bounceGameAll');
                cc.audioManager.playClickEffect();
            }
        } catch (error) {
            console.log(error)
        }
    },
    // update (dt) {},
});
