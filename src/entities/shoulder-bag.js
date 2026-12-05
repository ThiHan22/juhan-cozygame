'use strict';

const ShoulderBag = (() => {
  // The wearer uses the same hip through every turn, independent of body mirroring.
  const angles={
    front:{shoulder:-5.6,hip:6.6,width:7.1},
    se:{shoulder:-5.2,hip:5.5,width:6.5},
    sw:{shoulder:-4.4,hip:7.5,width:7.2},
    back:{shoulder:5.6,hip:-6.6,width:7.1},
    ne:{shoulder:4.5,hip:-7.5,width:7.2},
    nw:{shoulder:5.2,hip:-5.5,width:6.5},
    right:{shoulder:-1.4,hip:3.7,width:4.1},
    left:{shoulder:.8,hip:2.5,width:6.4},
  };
  const seam='#805c42';
  function draw(context,facing,stride=0) {
    const {shoulder,hip,width}=angles[facing]??angles.front;
    const strapEnd=-18.8;
    const swing=Math.sin(stride)*.52;
    const strap=new Path2D(`M${shoulder} -31.1 Q${(shoulder+hip)*.52} -23.5 ${hip+swing} ${strapEnd}`);
    context.save();
    context.lineCap='round';
    context.lineJoin='round';
    context.strokeStyle=seam;
    context.lineWidth=2.7;
    context.stroke(strap);
    context.strokeStyle='#f4e1ba';
    context.lineWidth=1.75;
    context.stroke(strap);

    context.translate(hip+swing,strapEnd);
    context.rotate(swing*.14);
    const half=width/2;
    const cloth=new Path2D(`M${-half} .1 Q0 1 ${half} -.6 L${half+.4} 7.1 Q0 9 ${-half+.2} 7.5 Z`);
    context.fillStyle='#f2d9ac';
    context.fill(cloth);
    context.strokeStyle=seam;
    context.lineWidth=.65;
    context.stroke(cloth);
    context.clip(cloth);
    const weave=new Path2D(`M${-half} 2 Q0 2.8 ${half} 1.5 M${-half} 6.6 Q0 7.1 ${half} 6.1`);
    for(const offset of [-.27,.27]) {
      const x=width*offset;
      weave.moveTo(x,3.1);
      weave.lineTo(x+width*.19,4.45);
      weave.lineTo(x,5.85);
      weave.lineTo(x-width*.19,4.55);
      weave.closePath();
    }
    context.strokeStyle='#a95442';
    context.lineWidth=.55;
    context.stroke(weave);
    context.restore();
  }

  return {draw};
})();
