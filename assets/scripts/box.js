
cc.Class({
    extends: cc.Component,

    properties: {
        boxtag: 0,
    },

    onLoad () {
        this.applyButtonStyle();
    },

    drawButton (color) {
        var oldGraphic = this.node.getChildByName("buttonGraphic");
        if (oldGraphic) {
            oldGraphic.destroy();
        }

        var bg = this.node.getChildByName("boxBgView");
        if (bg) {
            bg.active = false;
        }

        var graphicNode = new cc.Node("buttonGraphic");
        graphicNode.zIndex = 0;
        this.node.addChild(graphicNode);
        var graphic = graphicNode.addComponent(cc.Graphics);
        var shadow = cc.color(94, 57, 60, 70);
        var hole = cc.color(103, 64, 70, 180);
        var light = cc.color(255, 255, 255, 80);

        graphic.fillColor = shadow;
        graphic.circle(0, -4, 30);
        graphic.fill();
        graphic.fillColor = color;
        graphic.circle(0, 0, 30);
        graphic.fill();
        graphic.fillColor = light;
        graphic.circle(-6, 8, 21);
        graphic.fill();
        graphic.fillColor = color;
        graphic.circle(0, 0, 26);
        graphic.fill();
        graphic.fillColor = hole;
        graphic.circle(-9, -9, 4.5);
        graphic.circle(9, 9, 4.5);
        graphic.circle(-9, 9, 4.5);
        graphic.circle(9, -9, 4.5);
        graphic.fill();
    },

    applyButtonStyle () {
        // Keep the original collider and durability label, while giving each tile a button-like palette.
        var palette = [
            cc.color(234, 142, 168),
            cc.color(241, 188, 103),
            cc.color(117, 184, 192),
            cc.color(138, 177, 112),
            cc.color(177, 133, 107),
            cc.color(221, 103, 105),
            cc.color(166, 145, 194),
            cc.color(238, 215, 166)
        ];
        var color = palette[Math.abs(parseInt(this.boxtag || 0)) % palette.length];
        this.node.color = color;
        this.drawButton(color);

        var labelNode = this.node.getChildByName("scoreLabel");
        if (labelNode) {
            labelNode.zIndex = 1;
            labelNode.color = cc.color(255, 248, 238);
            var label = labelNode.getComponent(cc.Label);
            if (label) {
                label.fontSize = 30;
                label.lineHeight = 32;
                var outline = labelNode.getComponent(cc.LabelOutline) || labelNode.addComponent(cc.LabelOutline);
                outline.color = cc.color(74, 42, 38);
                outline.width = 3;
            }
        }
    },

    start () {

    },

    // update (dt) {},
});
