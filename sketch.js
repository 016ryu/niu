const Engine = Matter.Engine,
      Runner = Matter.Runner,
      World = Matter.World,
      Bodies = Matter.Bodies,
      Constraint = Matter.Constraint,
      Body = Matter.Body;

let engine, world, runner;
let softBodies = []; 
let constraints = [];
let cols = 16, rows = 12;
let spacing = 25;
let z2, x1, h1;
let canvas;

function preload() {
  z2 = loadImage("z2.png"); 
  x1 = loadImage("x1.png"); 
  h1 = loadImage("x2.png"); 
}

function setup() {
  canvas = createCanvas(windowWidth-20, windowHeight-20, WEBGL);

  engine = Engine.create();
  world = engine.world;
  world.gravity.y = 0.2;

  runner = Runner.create();
  Runner.run(runner, engine);

  // 墙体
  const halfW = width/2;
  const halfH = height/2;
  let walls = [
    Bodies.rectangle(0, halfH+50, width+100, 100, {isStatic:true}),
    Bodies.rectangle(0, -halfH-50, width+100, 100, {isStatic:true}),
    Bodies.rectangle(-halfW-50, 0, 100, height+100, {isStatic:true}),
    Bodies.rectangle(halfW+50, 0, 100, height+100, {isStatic:true})
  ];
  World.add(world, walls);

  // 添加软体图片
  softBodies.push(addSoftBody(-100, 0, z2, 0.4));      // z2
  softBodies.push(addSoftBody(150, 0, x1, 0.8));     // x1
  softBodies.push(addSoftBody(0, -200, h1, 0.6));      // h1
}

function addSoftBody(x, y, img, scale=1){
  let bodyGrid = [];
  let particleOptions = { 
    friction:0.05, 
    restitution:0.8,
    collisionFilter: { group: -1 }
  };

  // 等比缩放
  let aspect = img.width / img.height;
  let baseW = cols * spacing * scale;   
  let baseH = baseW / aspect;  

  for(let i=0;i<cols;i++){
    bodyGrid[i] = [];
    for(let j=0;j<rows;j++){
      let px = x + (i/(cols-1) - 0.5) * baseW;
      let py = y + (j/(rows-1) - 0.5) * baseH;
      let particle = Bodies.circle(px, py, 10, particleOptions);
      World.add(world, particle);
      bodyGrid[i][j] = particle;
    }
  }

  // 创建约束
  for(let i=0;i<cols;i++){
    for(let j=0;j<rows;j++){
      if(i<cols-1){
        let c = Constraint.create({ bodyA: bodyGrid[i][j], bodyB: bodyGrid[i+1][j], stiffness:0.25 });
        World.add(world,c); constraints.push(c);
      }
      if(j<rows-1){
        let c = Constraint.create({ bodyA: bodyGrid[i][j], bodyB: bodyGrid[i][j+1], stiffness:0.25 });
        World.add(world,c); constraints.push(c);
      }
      if(i<cols-1 && j<rows-1){
        let c1 = Constraint.create({ bodyA: bodyGrid[i][j], bodyB: bodyGrid[i+1][j+1], stiffness:0.25 });
        let c2 = Constraint.create({ bodyA: bodyGrid[i+1][j], bodyB: bodyGrid[i][j+1], stiffness:0.25 });
        World.add(world,c1); World.add(world,c2);
        constraints.push(c1,c2);
      }
    }
  }

  return {grid: bodyGrid, img: img};
}

function draw() {
  background(255);

  // 鼠标拖动软体
  if(mouseIsPressed){
    const mx = mouseX - width/2;
    const my = mouseY - height/2;

    for(let sb of softBodies){
      let nearest = null;
      let minDist = Infinity;
      for(let i=0;i<cols;i++){
        for(let j=0;j<rows;j++){
          let p = sb.grid[i][j];
          let dx = mx - p.position.x;
          let dy = my - p.position.y;
          let dist = sqrt(dx*dx + dy*dy);
          if(dist < minDist){
            minDist = dist;
            nearest = p;
          }
        }
      }
      let maxDist = spacing * 2.2; 
      if(nearest && minDist < maxDist){
        const forceScale = 0.005; 
        let fx = (mx - nearest.position.x) * forceScale;
        let fy = (my - nearest.position.y) * forceScale;
        Body.applyForce(nearest, nearest.position, {x: fx, y: fy});
      }
    }
  }

  // 绘制软体图片
  for(let sb of softBodies){
    let grid = sb.grid;
    let img = sb.img;

    for(let i=0;i<cols-1;i++){
      for(let j=0;j<rows-1;j++){
        let b00 = grid[i][j].position;
        let b10 = grid[i+1][j].position;
        let b01 = grid[i][j+1].position;
        let b11 = grid[i+1][j+1].position;

        let u0 = i/(cols-1)*img.width;
        let u1 = (i+1)/(cols-1)*img.width;
        let v0 = j/(rows-1)*img.height;
        let v1 = (j+1)/(rows-1)*img.height;

        beginShape();
        texture(img);
        vertex(b00.x, b00.y, u0, v0);
        vertex(b10.x, b10.y, u1, v0);
        vertex(b11.x, b11.y, u1, v1);
        vertex(b01.x, b01.y, u0, v1);
        endShape(CLOSE);
      }
    }
  }
}