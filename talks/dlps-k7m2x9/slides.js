// Slide content. One entry per slide; build() at the bottom turns them into reveal.js sections.
// Layout is on a fixed 1920x1080 canvas. Speaker notes: press S. Math: KaTeX, $...$ and $$...$$.

const TALK = {
  speaker: "Shixun Huang",
  where: "PhD Student · University of British Columbia",
};

const PAPERS = {
  prio: '<a href="https://alessange.github.io/prio/" target="_blank" rel="noopener">Huang et al. PRIO: Pre-trained Representation for Interactive Objects in 4D Worlds. arXiv 2611.25500, 2026.</a>',
  wp: '<a href="https://worldparticle.github.io/WorldParticle_Web/" target="_blank" rel="noopener">Wang, Guo, Chen et al. WorldParticle: Unified World Simulation of Lagrangian Particle Dynamics via Transformer. SIGGRAPH Asia 2026.</a>',
};
const refs = (...keys) => '<div class="refs">' + keys.map((k) => PAPERS[k]).join("<br>") + "</div>";

const media = (p) => "media/" + p;
function vid(path, caption, style, credit) {
  const name = path.split("/").pop().replace(/\.mp4$/, "");
  return '<figure class="fig" style="' + (style || "") + '">' +
    '<video class="frame" data-autoplay muted loop playsinline preload="auto" poster="' + media("posters/" + name + ".jpg") + '" data-src="' + media(path) + '"></video>' +
    (caption ? "<figcaption>" + caption + "</figcaption>" : "") +
    (credit ? '<div class="credit">' + credit + "</div>" : "") + "</figure>";
}
function img(path, caption, style) {
  return '<figure class="fig" style="' + (style || "") + '"><img src="' + media(path) + '" alt="">' +
    (caption ? "<figcaption>" + caption + "</figcaption>" : "") + "</figure>";
}
const demo = (name, style, attrs) => '<div class="demo" data-demo="' + name + '" data-prevent-swipe style="' + style + '" ' + (attrs || "") + "></div>";
const H = String.raw;

const GREEN = "#3f8f5f", BLUEC = "#2a5fa0", REDC = "#c0282d";

const SECTIONS = [
  // ================================================================== intro
  { key: "intro", name: "Opening", tag: "Introduction", color: "#8c8c8c", slides: [
    { id: "title", bare: true, cls: "title-slide", minutes: 0.4, html: H`
      <div style="position:absolute;left:0;top:0;width:1920px;height:1080px">
        ${demo("jelly", "position:absolute;right:40px;top:60px;width:900px;height:900px", 'data-lively="1"')}
        <div style="position:absolute;left:120px;top:250px;width:900px">
          <div class="t1">Deep Learning for<br>Physics Simulation</div>
          <div class="t2" style="margin-top:30px">by solving it</div>
          <div class="t2 fade2">by shrinking it</div>
          <div class="t2 fade3">by learning it</div>
          <div style="margin-top:70px;font-size:32px">
            <div class="b">${TALK.speaker}</div>
            <div style="color:var(--cap);font-size:27px;margin-top:6px">${TALK.where}</div>
            <div style="color:var(--cap);font-size:27px;margin-top:2px">AI 360 Guest Lecture</div>
          </div>
        </div>
        <img src="${media("ubc.png")}" alt="UBC" style="position:absolute;left:120px;bottom:84px;height:54px">
        <div class="hint" style="position:absolute;right:40px;bottom:84px;width:900px;text-align:center">Not a video. These are being simulated right now: drag one.</div>
      </div>`,
      notes: `<p>Hi everyone, I am Shixun, a PhD student at UBC. Before I say anything: the blobs on the right are not a video. This laptop is solving for their motion right now. Somebody drag one into another.</p>
<p>I work on getting computers to predict how things move, fast. Today I will show you three ways to do it. Solve the physics directly. Shrink the problem. Or let a neural network learn the physics.</p>` },

    { id: "what-is-sim", title: "Physics Simulation: Predict What Happens Next", minutes: 0.5, html: H`
      <div class="row" style="margin-top:44px;align-items:flex-start;gap:70px">
        <div>
          ${demo("jelly", "width:980px;height:640px;outline:1px solid var(--line)")}
          <div class="hint" style="text-align:center;margin-top:10px">Drag, throw, squash. They collide with each other.</div>
        </div>
        <div class="grow" style="padding-top:10px">
          <div class="cols" style="grid-template-columns:1fr;gap:36px;--fs:29px">
            <div><h4>Film and games</h4><p>Water, cloth, hair, snow, destruction. Nobody animates these by hand any more.</p></div>
            <div><h4>Robotics</h4><p>A robot can fail a million times in simulation before it touches real hardware.</p></div>
            <div><h4>Engineering and science</h4><p>Crash the car, load the bridge, fold the protein, before building anything.</p></div>
          </div>
        </div>
      </div>
      <div class="foot b" style="color:var(--ink)">Input: the state of the world now. Output: the state a moment later. Repeat.</div>`,
      notes: `<p>A simulator answers one question over and over: given the world now, what does it look like one small time step later?</p>
<p>You have all seen the output. Film water and cloth, game physics, and increasingly robot training: policies are trained in simulation and then moved to the real robot.</p>
<p>Transition: that question has a name you have heard.</p>` },

    { id: "world-model", title: "A Simulator Is a World Model", minutes: 0.7, html: H`
      <div class="flow" style="margin-top:110px;font-size:34px">
        <div class="bx">state $s_t$<small>the world now</small></div>
        <div class="ar">+</div>
        <div class="bx">action $a_t$<small>a push, a grab, a robot command</small></div>
        <div class="ar">→</div>
        <div class="bx net">$f$<small>the world model</small></div>
        <div class="ar">→</div>
        <div class="bx">state $s_{t+1}$<small>the world a moment later</small></div>
      </div>
      <div class="cols" style="grid-template-columns:1fr 1fr 1fr;gap:40px;margin-top:100px;--fs:31px">
        <div class="panel"><h4>Classical simulator</h4><p>$f$ is written by hand from the laws of physics. The state is 3D geometry.</p></div>
        <div class="panel"><h4>Video world model</h4><p>$f$ is a network trained on video. The state is pixels: it looks right, but there is no 3D object to grab.</p></div>
        <div class="panel" style="outline:3px solid var(--bar)"><h4>This talk</h4><p>3D state and real actions, with a network doing part of the work, or all of it.</p></div>
      </div>
      <div class="foot b" style="color:var(--ink)">A world you can act in needs objects that respond to your actions. That is a physics problem.</div>`,
      notes: `<p>A world model is a function: state and action in, next state out. A simulator is one, written by hand. A video model is one too, in pixels.</p>
<p>Today we keep a 3D state and let a network do some or all of it.</p>` },

    { id: "roadmap", title: "Three Ways to Get the Next State", minutes: 0.5, html: H`
      <div class="road" style="margin-top:150px">
        <div class="stop" style="--c:${GREEN}"><div class="n">PART 1</div><h3>Solve It</h3><p>Write down the physics and solve the equations at every time step.</p><div class="role">Neural network: <b>none</b></div></div>
        <div class="why"><span>→</span>accurate,<br>but too slow</div>
        <div class="stop" style="--c:${BLUEC}"><div class="n">PART 2</div><h3>Shrink It</h3><p>Keep the physics, but solve it in a tiny space of coordinates.</p><div class="role">Neural network: <b>part of $f$</b> · PRIO</div></div>
        <div class="why"><span>→</span>still needs<br>equations</div>
        <div class="stop" style="--c:${REDC}"><div class="n">PART 3</div><h3>Learn It</h3><p>Let a network learn the time step itself from examples.</p><div class="role">Neural network: <b>all of $f$</b> · WorldParticle</div></div>
      </div>
      <div class="foot">Three ways to build $f$ from the last slide. Each part fixes a limit of the one before.</div>`,
      notes: `<p>Three parts. In each one the network does more of the work. Part 1, classical simulation: accurate, but slow. Part 2: keep the physics, make the problem tiny; that is our project, PRIO. Part 3: the network replaces the solver; that is WorldParticle.</p>` },
  ] },

  // ================================================================== solve
  { key: "solve", name: "Part 1 · Solve it", tag: "Solve It", color: GREEN, slides: [
    { id: "newton", title: "From Newton's Law to One Time Step", minutes: 0.7, html: H`
      <div class="row" style="margin-top:80px;gap:70px;align-items:flex-start">
        <div style="width:900px">
          <div class="steps">
            <div class="s"><div class="i">1</div><div><h4>Newton's second law, for every point</h4><p class="eqn" style="text-align:left;margin-top:8px">$M\,\ddot{x} = F(x)$</p></div></div>
            <div class="s"><div class="i">2</div><div><h4>Cut time into steps of length $h$</h4><p class="eqn" style="text-align:left;margin-top:8px">$M\,\dfrac{x_{t+1} - 2x_t + x_{t-1}}{h^2} = F(x_{t+1})$</p></div></div>
            <div class="s"><div class="i">3</div><div><h4>Solve for $x_{t+1}$</h4><p>$x_{t+1}$ is on both sides. So every frame, we must solve an equation.</p></div></div>
          </div>
        </div>
        <div class="grow panel" style="margin-top:6px">
          <div class="cols" style="grid-template-columns:1fr;gap:22px;--fs:29px">
            <p><span class="b">$x$</span> &nbsp; the state: positions of all $n$ points, stacked. $3n$ numbers</p>
            <p><span class="b">$\ddot{x}$</span> &nbsp; acceleration</p>
            <p><span class="b">$M$</span> &nbsp; the mass of each point</p>
            <p><span class="b">$F(x)$</span> &nbsp; forces: elasticity, gravity, contact, and your push (the action)</p>
            <p><span class="b">$h$</span> &nbsp; step length, for example 1/60 s</p>
          </div>
        </div>
      </div>
      <div class="foot">We use the force at the <span class="b" style="color:var(--ink)">new</span> position. This keeps the simulation stable.</div>`,
      notes: `<p>You know F = ma. Stack the positions of every point into one long vector x: that is the state from the world-model slide. Mass times acceleration equals force, and your push is part of the force.</p>
<p>A computer cannot do continuous time, so we cut it into steps of length h. That gives step 2.</p>
<p>Notice the force is taken at the new, unknown position. That keeps the simulation stable, but it puts the unknown on both sides. So every frame is an equation to solve.</p>
<p>Transition: there is a nicer way to look at that equation.</p>` },

    { id: "lazy", title: "Every Time Step Is a Minimization", minutes: 0.9, html: H`
      <div class="row" style="margin-top:30px;align-items:flex-start;gap:56px">
        <div>
          ${demo("energy", "width:960px;height:500px")}
          <div class="hint" style="text-align:center;margin-top:2px">Click anywhere on the curve to drop the ball.</div>
        </div>
        <div class="grow" style="padding-top:16px">
          <div class="cols" style="grid-template-columns:1fr;gap:28px;--fs:29px">
            <div><h4>Forces come from an energy</h4><p>A stretched spring stores energy $E(x)$. The force points downhill: $F(x) = -\nabla E(x)$.</p></div>
            <div><h4 class="sec">So the time step is a minimum</h4><p>The equation on the last slide says: the slope of $E_{\text{step}}$ is zero.</p></div>
          </div>
        </div>
      </div>
      <div class="eqn" style="margin-top:18px;font-size:42px">$x_{t+1} = \arg\min_x E_{\text{step}}(x), \qquad E_{\text{step}}(x) = \underbrace{\tfrac{1}{2h^2}\,\lVert x - \tilde{x} \rVert_M^2}_{\text{stay close to where you were heading}} + \underbrace{E(x)}_{\text{lower the stored energy}}$</div>
      <div style="font-size:27px;color:var(--ink2);text-align:center;margin-top:8px">$\tilde{x} = 2x_t - x_{t-1}$: where the object would go with no forces. &nbsp; $\lVert\cdot\rVert_M$: distance, weighted by mass.</div>`,
      notes: `<p>Forces come from an energy, like a stretched spring. So the equation from the last slide is the same as finding the lowest point of this function, which I will call E-step.</p>
<p>Click the curve: the ball finding the valley is one time step. This is called the variational view. For us it means: simulation is optimization.</p>
<p>Transition: this object has one number. Let us add one more.</p>` },

    { id: "landscape", title: "Two Unknowns: a Landscape", minutes: 0.6, html: H`
      <div class="row" style="margin-top:20px;gap:50px;align-items:center">
        <div>
          ${demo("landscape3d", "width:1060px;height:700px")}
          <div class="hint" style="text-align:center">Click the surface to drop the ball. The ball is only a picture: a real solver jumps.</div>
        </div>
        <div class="grow">
          <div class="cols" style="grid-template-columns:1fr;gap:34px;--fs:29px">
            <div><h4>Same idea, one more axis</h4><p>Two unknowns give a surface. The step still ends at the bottom of a valley.</p></div>
            <div><h4 class="sec">How a solver walks downhill</h4><p>Newton's method: fit a bowl at the current point, jump to its bottom, repeat. Each jump solves a linear system as large as the number of unknowns.</p></div>
            <div><h4>Now imagine $3n$ axes</h4><p>A real object does this in tens or hundreds of thousands of dimensions.</p></div>
          </div>
        </div>
      </div>`,
      notes: `<p><b>Skippable if short on time.</b></p>
<p>With two unknowns the energy is a surface. Click it: the ball still ends in a valley.</p>
<p>A real solver uses Newton's method: fit a bowl at the current guess, jump to its bottom, repeat. Each jump solves a linear system as large as the number of unknowns.</p>
<p>That is fine for two unknowns. A real object has three per point.</p>` },

    { id: "catch", title: "The Catch: the Size of the Problem", minutes: 0.6, html: H`
      <div class="row" style="margin-top:24px;gap:60px;align-items:flex-start">
        ${demo("meshres", "width:920px;height:720px")}
        <div class="grow" style="padding-top:40px">
          <div class="cols" style="grid-template-columns:1fr 1fr;gap:26px">
            <div class="panel stat"><div class="n">$3n$</div><div class="l">unknowns for $n$ points</div></div>
            <div class="panel stat"><div class="n sec">$3n \times 3n$</div><div class="l">linear system per solver iteration</div></div>
          </div>
          <p class="lead" style="margin-top:44px">Smooth shapes need many points.</p>
          <p style="font-size:30px;color:var(--ink2);margin-top:14px;line-height:1.3">And all of them are coupled: moving one point changes the force on its neighbors, so they cannot be solved one at a time.</p>
          <p style="font-size:30px;color:var(--ink2);margin-top:14px;line-height:1.3">Several solves per frame, 60 frames per second.</p>
        </div>
      </div>
      <div class="foot b" style="color:var(--ink)">Accurate, but slow. Do we really need that many unknowns to describe a squashed toy?</div>`,
      notes: `<p>Move the slider. A smooth shape needs thousands of points, and the unknowns are three times that.</p>
<p>They are all coupled, so every solver iteration is one big linear system. Several per frame, sixty frames per second.</p>
<p>Transition, and this is the question of Part 2: when you squash a plush toy, do its ten thousand points really move independently?</p>` },
  ] },

  // ================================================================== shrink
  { key: "shrink", name: "Part 2 · Shrink it", tag: "Shrink It", color: BLUEC, slides: [
    { id: "sec-shrink", bare: true, cls: "section-slide", minutes: 0.2, html: H`
      ${demo("puppet", "position:absolute;right:40px;top:240px;width:1050px;height:600px", 'data-bare="1"')}
      <div style="position:absolute;left:120px;top:380px;width:800px">
        <div class="kicker"><i></i>Part 2 · Fewer unknowns</div>
        <h1>Shrink<br>the Problem</h1>
        <div class="sub">Neighboring points move together.<br>A few numbers can describe the whole shape.</div>
      </div>`,
      notes: `<p>No, they do not move independently. Neighbouring points move together. That redundancy is what Part 2 exploits.</p>` },

    { id: "puppet", title: "720 Points, Three Knobs", minutes: 0.7, html: H`
      <div class="row" style="margin-top:36px;align-items:center;gap:60px">
        ${demo("puppet", "width:1060px;height:600px;outline:1px solid var(--line)")}
        <div class="grow">
          <div class="ctrl">
            <label><span class="k">Bend</span><input type="range" data-knob="bend" min="-1" max="1" step="0.01" value="0"></label>
            <label><span class="k">Stretch</span><input type="range" data-knob="stretch" min="-1" max="1" step="0.01" value="0"></label>
            <label><span class="k">Wiggle</span><input type="range" data-knob="wiggle" min="0" max="1" step="0.01" value="0"></label>
          </div>
          <div style="display:flex;gap:28px;margin-top:50px;align-items:center">
            <div class="stat"><div class="n">720</div><div class="l">points (2D) = 1,440 coordinates</div></div>
            <div style="font-size:54px;color:var(--muted)">→</div>
            <div class="stat"><div class="n sec">3</div><div class="l">knobs</div></div>
          </div>
        </div>
      </div>
      <div class="foot">A solver over the knobs has <span class="b" style="color:var(--ink)">3 unknowns instead of 1,440</span>.</div>`,
      notes: `<p>This caterpillar is 720 points in 2D, so 1,440 numbers. But I only control three sliders. Try them.</p>
<p>Every pose you can reach is described by three numbers. A solver that searched over those would have 3 unknowns, not 1,440.</p>
<p>The price: it can only do what the knobs allow. So everything depends on having good knobs.</p>
<p>Transition: how do the knobs become a shape?</p>` },

    { id: "subspace", title: "From Knobs to Shape: a Decoder", minutes: 0.7, html: H`
      <div class="flow" style="margin-top:50px;font-size:34px">
        <div class="bx">$q \in \mathbb{R}^{K}$<small>the $K$ knobs, far fewer than $3n$</small></div><div class="ar">→</div>
        <div class="bx net">decoder $g$</div><div class="ar">→</div>
        <div class="bx">$x = g(q) \in \mathbb{R}^{3n}$<small>positions of all points</small></div>
      </div>
      <div class="cap" style="font-size:28px;margin-top:14px">The decoder half of an autoencoder: a few latent numbers in, the full state out.</div>
      <div style="display:flex;justify-content:center;margin-top:26px">${demo("puppet", "width:900px;height:210px;outline:1px solid var(--line)", 'data-bare="1"')}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:36px;margin-top:30px">
        <div class="panel" style="padding:24px 30px"><h4 style="font-size:33px">The traditional way</h4><p style="font-size:28px;color:var(--ink2);margin-top:10px;line-height:1.3">The decoder is built by hand (rigging) or by a formula (vibration modes), one object at a time.</p></div>
        <div class="panel" style="padding:24px 30px"><h4 style="font-size:33px" class="sec">With deep learning</h4><p style="font-size:28px;color:var(--ink2);margin-top:10px;line-height:1.3">The decoder is a neural network, for example an MLP, trained on examples of the object deforming: one network per object.</p></div>
      </div>
      <div class="foot">Next: why a few knobs make the solver fast.</div>`,
      notes: `<p>What turns knobs into a shape is a decoder, like the decoder half of an autoencoder: a few numbers in, every point position out.</p>
<p>Traditionally the decoder is built by hand or by a formula, one object at a time. With deep learning it is a network trained on that object.</p>
<p>Transition: why bother? Here is the solver without knobs, and with them.</p>` },

    { id: "fullspace", title: "Full Space: Search Everywhere", minutes: 0.6, html: H`
      ${demo("manifold", "position:relative;width:1744px;height:640px;margin-top:20px", 'data-mode="0"')}
      <div style="position:absolute;left:1040px;right:0;top:330px">
        <h4 style="font-size:34px;font-weight:700">Every coordinate is an unknown</h4>
        <p style="font-size:29px;color:var(--ink2);margin-top:10px;line-height:1.3">The solver searches the whole space for the minimum of $E_{\text{step}}$: $3n$ numbers, all coupled.</p>
        <div class="eqn" style="font-size:38px;margin-top:26px">$x_{t+1} = \arg\min_{x \in \mathbb{R}^{3n}} E_{\text{step}}(x)$</div>
      </div>
      <div class="foot">Each box axis is one coordinate of one point. Three are drawn; there are $3n$.</div>`,
      notes: `<p>This is the classical solver, drawn as a search. Gold is the answer for this time step. Black is the solver's current guess.</p>
<p>It has to search the whole box, because every coordinate is its own unknown. And it repeats this every time step.</p>` },

    { id: "manifold", title: "Reduced Space: Search Only the Latent Space", minutes: 0.7, html: H`
      ${demo("manifold", "position:relative;width:1744px;height:640px;margin-top:20px", 'data-mode="1"')}
      <div style="position:absolute;left:1040px;right:0;top:330px">
        <h4 style="font-size:34px;font-weight:700" class="sec">Constrain the state to the latent space</h4>
        <p style="font-size:29px;color:var(--ink2);margin-top:10px;line-height:1.3">Now the unknown is $q$: only $K$ numbers. Same minimization, far smaller search.</p>
        <div class="eqn" style="font-size:38px;margin-top:26px">$q_{t+1} = \arg\min_{q \in \mathbb{R}^{K}} E_{\text{step}}(g(q))$</div>
      </div>
      <div class="foot"><span class="b" style="color:var(--ink)">Same problem, solved much faster: this is reduced-order modeling.</span> The catch: every object needs its own decoder.</div>`,
      notes: `<p>Same problem, with the knobs. The blue surface is every shape the decoder can make. The guess only moves along that surface, so it arrives much sooner. That is reduced-order modeling, and the point is speed.</p>
<p>One catch: this decoder was made for this one object. A new object means starting over.</p>
<p>Transition: could one network do it for any object?</p>` },

    { id: "prio-name", bare: true, cls: "name-slide", minutes: 0.5, html: H`
      <div style="position:absolute;left:120px;top:150px;width:900px">
        <div class="kicker" style="font-size:30px;color:var(--muted);display:flex;gap:14px;align-items:center"><i style="display:inline-block;width:14px;height:14px;border-radius:50%;background:var(--sec)"></i>Our work</div>
        <div class="acr sec" style="margin-top:20px">PRIO</div>
        <div class="full"><b>P</b>re-trained <b>R</b>epresentation for<br><b>I</b>nteractive <b>O</b>bjects in 4D Worlds</div>
        <div class="auth">Shixun Huang, Lifu Wei, Yue Chang, Chen Geng, Heng Zhang, Jinhyung Ahn,<br>Caoliwen Wang, Siyuan Chen, Donglai Xiang, Jiajun Wu, Peter Yichen Chen</div>
        <div class="logos">
          <img src="${media("logos/ubc.png")}" alt="UBC" style="height:38px"><img src="${media("logos/uoft.png")}" alt="University of Toronto" style="height:58px"><img src="${media("logos/stanford.png")}" alt="Stanford" style="height:38px"><img src="${media("logos/yonsei.png")}" alt="Yonsei" style="height:38px"><img src="${media("logos/nvidia.png")}" alt="NVIDIA" style="height:28px">
        </div>
        <div class="venue" style="margin-top:26px">arXiv 2611.25500</div>
        <div style="font-size:30px;color:var(--ink2);margin-top:34px;line-height:1.3">One network gives a new 3D object its knobs and its decoder, with no training for that object. A building block for <span class="b" style="color:var(--ink)">interactive 4D world models</span> (4D = 3D plus time).</div>
      </div>
      <div style="position:absolute;right:70px;top:270px;width:820px">${vid("prio/orbit.mp4", "These objects were static. Now they move, deform and respond.", "width:820px")}</div>`,
      notes: `<p>This is our project, PRIO. Today we can generate whole 3D scenes, but nothing in them moves. PRIO takes a static 3D object and returns its knobs and its decoder, with no training for that object.</p>
<p>The first word of the name is the key.</p>` },

    { id: "why-pretrained", title: "Why \"Pre-trained\"?", minutes: 0.8, html: H`
      <table class="cmp" style="margin-top:70px;font-size:34px;--pad:28px">
        <tr><th></th><th>A language model</th><th class="sec">PRIO</th></tr>
        <tr><td>Pre-trained once on</td><td>a very large amount of text</td><td><span class="b">2,142</span> simulated objects, <span class="b">1.25 M</span> frames of them being pressed, pulled, twisted</td></tr>
        <tr><td>What it picks up</td><td>how language is put together</td><td>how objects deform: thin parts bend, limbs swing, bulk squashes</td></tr>
        <tr><td>A new input</td><td>a sentence it has never seen</td><td>a shape it has never seen</td></tr>
        <tr><td>Training for that input</td><td>none</td><td><span class="b">none</span>: one forward pass returns its latent space and decoder</td></tr>
      </table>
      <div class="foot b" style="color:var(--ink)">Pre-trained = the expensive learning happens once, before the network ever sees your object.</div>
      ${refs("prio")}`,
      notes: `<p>Pre-training means the expensive part happens once, ahead of time, on a broad dataset. Then the model handles new inputs without further training.</p>
<p>For PRIO the dataset is 2,142 simulated objects being pressed, pulled and twisted: 1.25 million frames. From that it picks up how shape relates to deformation.</p>
<p>At use time you show it a shape it has never seen, and one forward pass returns that object's latent space and decoder.</p>` },

    { id: "prio-pipeline", title: "One Forward Pass, Then Pure Physics", minutes: 0.8, html: H`
      <div class="row" style="margin-top:60px;gap:50px;align-items:flex-start">
        <div style="width:1010px">
          <div style="display:flex;gap:16px">
            ${vid("prio/mesh_press.mp4", "<b>Triangle mesh</b>", "width:326px")}
            ${vid("prio/points_press.mp4", "<b>Point cloud</b>", "width:326px")}
            ${vid("prio/gaussians_press.mp4", "<b>3D Gaussians</b>", "width:326px")}
          </div>
          <div class="small" style="text-align:center;margin-top:10px">The same toy in three formats. Grey ball: what presses it.</div>
          <div class="flow" style="margin-top:40px">
            <div class="bx">static<br>geometry</div><div class="ar">→</div>
            <div class="bx net">PRIO<small>once per object</small></div><div class="ar">→</div>
            <div class="bx">latent space + decoder<small>$K = 512$ knobs</small></div><div class="ar">→</div>
            <div class="bx">solver on $q$<small>every time step</small></div>
          </div>
        </div>
        <div class="grow" style="padding-top:20px">
          <div class="cols" style="grid-template-columns:1fr;gap:44px;--fs:31px">
            <div><h4 style="font-size:36px">Works on any 3D format</h4><p>Meshes, point clouds, or 3D Gaussians (soft blobs from a 3D scan). Same network.</p></div>
            <div><h4 style="font-size:36px" class="sec">The network runs once</h4><p>After that, a normal physics solver moves 512 numbers. Same minimization as Part 1.</p></div>
          </div>
        </div>
      </div>
      ${refs("prio")}`,
      notes: `<p>Geometry goes in. PRIO runs once and returns the latent space and decoder. Then a normal physics solver moves 512 numbers at every step. The network is not called again.</p>
<p>And the same network works on meshes, point clouds and 3D Gaussians.</p>
<p>Transition: demos.</p>` },

    { id: "prio-world", title: "PRIO: One Photo Becomes a World You Can Touch", minutes: 0.6, html: H`
      <div class="row" style="margin-top:26px;gap:50px;align-items:flex-start">
        ${vid("prio/walkthrough.mp4", "", "width:1330px")}
        <div class="grow">
          ${img("prio/photo.jpg", "The only input: this photo.", "width:360px")}
          <p style="font-size:30px;color:var(--ink2);margin-top:34px;line-height:1.3">A 3D generator builds the room.<br>PRIO makes the objects respond.</p>
        </div>
      </div>
      ${refs("prio")}`,
      notes: `<p>We start from one photograph. A 3D generator turns it into a room. PRIO gives the bunny, the bear and the laptop their latent spaces. Now you can walk in and grab them.</p>` },

    { id: "prio-robots", title: "PRIO: Fast Enough for Robots to Interact", minutes: 0.6, html: H`
      <div style="display:grid;grid-template-columns:680px 680px;gap:22px 30px;justify-content:center;margin-top:18px">
        ${vid("prio/humanoid_pillow.mp4", "A humanoid presses a pillow")}
        ${vid("prio/humanoid_plush_toys.mp4", "Tidying up plush toys")}
        ${vid("prio/kitchen.mp4", "Kitchen: microwave door · <b>103 FPS</b> (30 FPS is real time)")}
        ${vid("prio/living_room.mp4", "Living room: pillow · <b>45 FPS</b>")}
      </div>`,
      notes: `<p>A humanoid presses a pillow and tidies plush toys. Below, objects in an apartment, at about 100 and 45 frames per second.</p>` },

    { id: "prio-real", title: "PRIO: From the Real World, in Real Time", minutes: 0.6, html: H`
      <div style="display:flex;gap:22px;margin-top:22px;justify-content:center;align-items:flex-start">
        ${vid("prio/dragon.mp4", "A plush dragon, from photos", "width:460px")}
        ${vid("prio/laptop.mp4", "A laptop, from photos", "width:460px")}
        ${vid("prio/cable.mp4", "A cable, from photos", "width:614px")}
      </div>
      <div style="display:flex;gap:22px;margin-top:18px;justify-content:center;align-items:flex-start">
        ${vid("prio/ficus_realtime.mp4", "Live screen recording, <b>127–241 FPS</b>: a ficus (3D Gaussians)", "width:590px")}
        ${vid("prio/flowers_realtime.mp4", "Live screen recording, <b>112–143 FPS</b>: flowers (point cloud)", "width:590px")}
      </div>
      <div class="foot" style="bottom:36px">No training for any of these objects.</div>`,
      notes: `<p>Top row: real objects reconstructed from photographs, then made interactive. No training for any of them.</p>
<p>Bottom row: live screen recordings, not offline renders. A robot arm is dragged through the plant with the mouse, well above 100 frames per second.</p>
<p>Transition: that was the good news. Now the limits.</p>` },

    { id: "bridge", title: "Limits of Part 2: Equations and a Rest Shape", minutes: 0.7, html: H`
      <div class="row" style="margin-top:70px;gap:60px;align-items:flex-start">
        <div style="width:860px">
          <div class="steps">
            <div class="s"><div class="i">1</div><div><h4>A solver in the loop</h4><p>So somebody must write down the energy $E$: a material model for this kind of matter.</p></div></div>
            <div class="s"><div class="i">2</div><div><h4>A rest shape</h4><p>The latent space describes motion away from the shape the object returns to when you let go.</p></div></div>
            <div class="s"><div class="i">✓</div><div><h4>That fits solids</h4><p>Plush toys, pillows, cables.</p></div></div>
          </div>
          <p class="lead b" style="margin-top:44px">Water? Sand? Honey?</p>
          <p style="font-size:29px;color:var(--ink2);margin-top:8px;line-height:1.3">No rest shape. And classically each one needs its own equations and its own hand-written solver.</p>
        </div>
        <div class="grow">${vid("wp/hero-fluid.mp4", "There is no rest shape to build a latent space around.", "width:800px", "Video: WorldParticle project page")}</div>
      </div>
      <div class="foot b" style="color:var(--ink)">What if the network learned the time step itself?</div>`,
      notes: `<p>Part 2 kept the solver. So someone still has to write the energy for the material. And the latent space is built around a rest shape.</p>
<p>That works for solids. Water has no rest shape, and each such material classically needs its own solver.</p>
<p>Next idea: do not shrink the solver. Replace it.</p>` },
  ] },

  // ================================================================== learn
  { key: "learn", name: "Part 3 · Learn it", tag: "Learn It", color: REDC, slides: [
    { id: "sec-learn", bare: true, cls: "section-slide", minutes: 0.2, html: H`
      <div style="position:absolute;right:70px;top:215px;width:900px">${vid("wp/stable-ours-particles.mp4", "A network moves every blue particle.", "width:900px", "Video: WorldParticle project page")}</div>
      <div style="position:absolute;left:120px;top:380px;width:720px">
        <div class="kicker"><i></i>Part 3 · Learned simulators</div>
        <h1>Learn<br>the Time Step</h1>
        <div class="sub">No hand-written equations for the material.</div>
      </div>`,
      notes: `<p>Part 3. In this clip the network was never given the equations of water. It moves every blue particle.</p>` },

    { id: "rollout", title: "A Network as the Time Step", minutes: 0.8, html: H`
      <div style="height:40px"></div>
      <div class="chain">
        <div class="st">$x_0$<small>start state</small></div><svg class="arw" viewBox="0 0 70 24"><line x1="2" y1="12" x2="56" y2="12" stroke="#333" stroke-width="4"/><path d="M52 2 L68 12 L52 22 Z" fill="#333"/></svg>
        <div class="net">$f_\theta$</div><svg class="arw" viewBox="0 0 70 24"><line x1="2" y1="12" x2="56" y2="12" stroke="#333" stroke-width="4"/><path d="M52 2 L68 12 L52 22 Z" fill="#333"/></svg>
        <div class="st">$x_1$</div><svg class="arw" viewBox="0 0 70 24"><line x1="2" y1="12" x2="56" y2="12" stroke="#333" stroke-width="4"/><path d="M52 2 L68 12 L52 22 Z" fill="#333"/></svg>
        <div class="net">$f_\theta$</div><svg class="arw" viewBox="0 0 70 24"><line x1="2" y1="12" x2="56" y2="12" stroke="#333" stroke-width="4"/><path d="M52 2 L68 12 L52 22 Z" fill="#333"/></svg>
        <div class="st">$x_2$</div><svg class="arw" viewBox="0 0 70 24"><line x1="2" y1="12" x2="56" y2="12" stroke="#333" stroke-width="4"/><path d="M52 2 L68 12 L52 22 Z" fill="#333"/></svg>
        <div class="net">$f_\theta$</div><svg class="arw" viewBox="0 0 70 24"><line x1="2" y1="12" x2="56" y2="12" stroke="#333" stroke-width="4"/><path d="M52 2 L68 12 L52 22 Z" fill="#333"/></svg>
        <div class="dots">···</div><svg class="arw" viewBox="0 0 70 24"><line x1="2" y1="12" x2="56" y2="12" stroke="#333" stroke-width="4"/><path d="M52 2 L68 12 L52 22 Z" fill="#333"/></svg>
        <div class="st">$x_T$<small>after $T$ steps</small></div>
      </div>
      <div class="cap" style="font-size:27px;margin-top:14px">The same network every step. Each output is the next input: a <span class="b" style="color:var(--ink)">rollout</span>.</div>
      <div class="row" style="margin-top:70px;gap:70px;align-items:flex-start">
        <div style="width:820px">
          <h4 style="font-size:36px;font-weight:700">Training</h4>
          <p style="font-size:31px;color:var(--ink2);margin-top:10px;line-height:1.3">Many pairs (state, next state). Make the prediction match the true next state:</p>
          <p class="eqn" style="font-size:40px;margin-top:16px">$\min_\theta \; \lVert f_\theta(x_t) - x_{t+1} \rVert^2$</p>
          <p style="font-size:27px;color:var(--cap);margin-top:22px;line-height:1.3">$f_\theta$: a network with weights $\theta$. It plays the role of the world model $f$.</p>
        </div>
        <div class="grow">
          <div class="panel"><p class="small" style="margin-bottom:6px">Part 1: a solver, given the energy</p><p class="eqn" style="font-size:38px">$x_{t+1} = \arg\min_x \; E_{\text{step}}(x)$</p></div>
          <div class="panel" style="margin-top:18px"><p class="small" style="margin-bottom:6px">Part 3: a network, given examples</p><p class="eqn" style="font-size:38px">$x_{t+1} = f_\theta(x_t)$</p></div>
        </div>
      </div>`,
      notes: `<p>In Part 1 the next state was the minimizer of an energy we wrote. Here it is the output of a network we trained on pairs of state and next state.</p>
<p>To simulate, apply the network to its own output, again and again. That is a rollout.</p>
<p>Transition: rollouts have one well-known problem.</p>` },

    { id: "drift", title: "The Hard Part: Errors Compound", minutes: 0.6, html: H`
      <div class="row" style="margin-top:20px;gap:60px;align-items:flex-start">
        ${demo("drift", "width:980px;height:740px")}
        <div class="grow" style="padding-top:60px">
          <div class="cols" style="grid-template-columns:1fr;gap:34px;--fs:29px">
            <div><h4>Training looks one step ahead</h4><p>A 0.5 % error per step looks excellent on the loss curve.</p></div>
            <div><h4 class="sec">A rollout takes hundreds</h4><p>Step 2 starts from a slightly wrong state, which the network never saw in training. The error feeds itself.</p></div>
            <div><h4>So ask: how long can it roll out?</h4><p>This is the test for every learned simulator.</p></div>
          </div>
        </div>
      </div>`,
      notes: `<p>Blue is the true motion. Red is a rollout where every step is slightly wrong. Move the slider: even at half a percent per step, after a few hundred steps red is far from blue.</p>
<p>Training measures one step. Use means hundreds, each starting from the previous output. So the question for any learned simulator is: how long can it roll out?</p>` },

    { id: "wp-name", bare: true, cls: "name-slide", minutes: 0.5, html: H`
      <div style="position:absolute;left:120px;top:150px;width:810px">
        <div class="kicker" style="font-size:30px;color:var(--muted);display:flex;gap:14px;align-items:center"><i style="display:inline-block;width:14px;height:14px;border-radius:50%;background:var(--sec)"></i>From our lab, with collaborators</div>
        <div class="acr sec" style="margin-top:20px;font-size:112px">WorldParticle</div>
        <div class="full" style="font-size:40px">Unified World Simulation of Lagrangian Particle Dynamics via Transformer</div>
        <div style="font-size:24px;color:var(--muted);margin-top:8px">Lagrangian: the particles move with the material.</div>
        <div class="auth">Caoliwen Wang, Minghao Guo, Siyuan Chen, Heng Zhang, Mengdi Wang, Xingyu Ni, Hanson Sun, Kunyi Wang, Zherong Pan, Kui Wu, Lingjie Liu, Yin Yang, Chenfanfu Jiang, Taku Komura, Wojciech Matusik, Peter Yichen Chen</div>
        <div class="logos" style="flex-wrap:wrap;gap:20px 30px;margin-top:30px"><img src="${media("logos/ubc.png")}" alt="ubc" style="height:34px"><img src="${media("logos/mit.png")}" alt="mit" style="height:30px"><img src="${media("logos/gatech.png")}" alt="gatech" style="height:40px"><img src="${media("logos/inria.png")}" alt="inria" style="height:30px"><img src="${media("logos/meta.png")}" alt="meta" style="height:26px"><img src="${media("logos/upenn.png")}" alt="upenn" style="height:40px"><img src="${media("logos/utah.png")}" alt="utah" style="height:34px"><img src="${media("logos/ucla.png")}" alt="ucla" style="height:26px"><img src="${media("logos/hku.png")}" alt="hku" style="height:30px"></div>
        <div class="venue" style="margin-top:26px">SIGGRAPH Asia 2026</div>
        <div style="font-size:30px;color:var(--ink2);margin-top:34px;line-height:1.3">One transformer simulates solids, fluids, sand, cloth and molecules as particles, and stays stable over long rollouts: a <span class="b" style="color:var(--ink)">particle world model</span>.</div>
      </div>
      <div style="position:absolute;right:70px;top:250px;width:860px">${vid("wp/hero-fluid.mp4", "A world model whose state is particles. One transformer moves them.", "width:860px", "Video: WorldParticle project page")}</div>`,
      notes: `<p>This is WorldParticle, by my labmates at UBC with collaborators, at SIGGRAPH Asia this year. A world model whose state is particles.</p>` },

    { id: "wp-how", title: "WorldParticle: Predict, Then Correct", minutes: 0.8, html: H`
      <div class="row" style="margin-top:70px;gap:50px;align-items:flex-start">
        <div style="width:800px">
          <div class="steps" style="gap:50px">
            <div class="s"><div class="i">1</div><div><h4>Predict (no learning)</h4><p>Move the particles with forces we already know, such as gravity.</p></div></div>
            <div class="s"><div class="i">2</div><div><h4>Correct (a transformer)</h4><p>Each particle becomes a token that describes its neighbors. Nearby tokens are merged, so far-apart particles can exchange information. Output: a small position and velocity fix for every particle.</p></div></div>
          </div>
        </div>
        <div class="grow">
          ${vid("wp/web-tokenizer.mp4", "", "width:880px", "Video: WorldParticle project page")}
        </div>
      </div>
      <div class="foot">The network only learns what is hard: how particles push on each other.</div>
      ${refs("wp")}`,
      notes: `<p><b>Skippable if short on time.</b></p>
<p>Two stages. First, move the particles with forces we already know, like gravity. No learning.</p>
<p>Second, a transformer corrects the result. Each particle becomes a token, tokens are merged so distant particles can exchange information, and the output is a small fix per particle.</p>` },

    { id: "wp-six", title: "One Architecture, Six Kinds of Matter", minutes: 0.6, html: H`
      <div class="row" style="margin-top:50px;gap:56px;align-items:flex-start">
        ${vid("wp/six_grid.mp4", "", "width:1180px", "Video: WorldParticle project page")}
        <div class="grow" style="padding-top:8px">
          <div style="font-size:33px;line-height:1.75">
            <div><span class="b">Molecules</span> <span class="mute">· molecular dynamics</span></div>
            <div><span class="b">Soft solids</span> <span class="mute">· elastic</span></div>
            <div><span class="b">Water</span> <span class="mute">· Newtonian fluid</span></div>
            <div><span class="b">Goo</span> <span class="mute">· non-Newtonian fluid</span></div>
            <div><span class="b">Sand</span> <span class="mute">· granular</span></div>
            <div><span class="b">Cloth</span></div>
          </div>
          <p style="font-size:29px;color:var(--ink2);margin-top:30px;line-height:1.3">Classically: six solvers. Here: <span class="b sec">one architecture</span>, one training recipe, one codebase.</p>
          <p style="font-size:27px;color:var(--cap);margin-top:16px;line-height:1.3">This answers the limit of Part 2: no separate solver per material.</p>
        </div>
      </div>
      ${refs("wp")}`,
      notes: `<p>The same architecture handles six kinds of matter: molecules, soft solids, water, goo, sand and cloth. Classically those are six different solvers. Here it is one architecture, one training recipe, one codebase.</p>` },

    { id: "wp-stable", title: "WorldParticle: Still Stable After 800 Steps", minutes: 0.7, html: H`
      <div class="row" style="margin-top:34px;gap:44px;align-items:flex-start">
        ${vid("wp/stable800.mp4", "<b>The drift test from before, 800 steps.</b> Five earlier learned simulators scatter or freeze. WorldParticle (right column) stays stable.", "width:1090px")}
        <div class="col" style="gap:14px">
          ${vid("wp/unseen.mp4", "Also works on setups it never saw.", "width:540px")}
          ${vid("wp/web-real-world.mp4", "Also learns from real recordings.", "width:540px")}
        </div>
      </div>
      ${refs("wp")}`,
      notes: `<p>Remember the drift demo. Here are 800 steps: five earlier learned simulators, and WorldParticle in the right column. The others scatter or freeze; the right column stays a pool of water.</p>
<p>It also works on setups it never saw in training, and it can learn from real recordings.</p>` },
  ] },

  // ================================================================== close
  { key: "close", name: "Closing", tag: "Wrap-up", color: "#6f55a8", slides: [
    { id: "two-roads", title: "Two Ways to Use a Network", minutes: 0.6, html: H`
      <table class="cmp" style="margin-top:60px;font-size:33px;--pad:26px">
        <tr><th></th><th style="color:${BLUEC}">Shrink It · PRIO</th><th style="color:${REDC}">Learn It · WorldParticle</th></tr>
        <tr><td>The network outputs</td><td>the latent space of an object, once</td><td>the next state, every step</td></tr>
        <tr><td>Material equations</td><td>needed, in the solver</td><td>not needed; material settings are an input</td></tr>
        <tr><td>Shown on</td><td>solid objects in scenes, real captures, robots</td><td>fluids, sand, goo, cloth, solids, molecules</td></tr>
        <tr><td>Main risk</td><td>motions outside the latent space</td><td>errors compounding over a rollout</td></tr>
      </table>
      <div class="foot b" style="color:var(--ink);bottom:96px">Both are world models over 3D state. A network builds part of $f$, or all of it.</div>
      ${refs("prio", "wp")}`,
      notes: `<p><b>Skippable if short on time.</b></p>
<p>Side by side. PRIO uses the network once per object, then runs physics in a small space. WorldParticle uses the network at every step.</p>
<p>Each has its risk: a latent space cannot produce a motion it does not contain, and a learned step has to fight compounding error.</p>` },

    { id: "takeaway", title: "Takeaway", minutes: 0.3, body: "center", html: H`
      <div class="takeaway">A simulation step is a minimization.<br>A network can shrink it.<br>Or a network can learn it.</div>
      <div class="takeaway-sub">Two routes to world models you can act in. Thank you. Questions?</div>`,
      notes: `<p>Three sentences to take home. A simulation step is a minimization. A pre-trained network can shrink it. Or a network can learn the step itself. Thank you.</p>` },
  ] },

  // ================================================================== appendix
  { key: "appendix", name: "Backup", tag: "Backup · Q&A", color: "#8c8c8c", slides: [
    { id: "qa-1", title: "Backup: Likely Questions", minutes: 0, html: H`
      <div class="cols" style="grid-template-columns:1fr 1fr;gap:40px 70px;margin-top:44px;--fs:28px">
        <div><h4>What should I learn to get into this?</h4><p>Linear algebra, multivariable calculus, numerical optimization, and PyTorch. The picture of a time step as a minimization is the entry point.</p></div>
        <div><h4>Why not just use a bigger GPU?</h4><p>Hardware helps by a constant factor. Going from tens of thousands of unknowns to a few hundred, or replacing the solver by one network pass, changes the size of the problem itself.</p></div>
        <div><h4>Where does the training data come from?</h4><p>Classical simulators, run ahead of time. PRIO: 2,142 objects, 1.25 M frames. WorldParticle also learns from real recordings.</p></div>
        <div><h4>Is this the same as AI video generation?</h4><p>No. Video models output pixels. These models move 3D points, so the result can be viewed from anywhere, grabbed, or handed to a robot.</p></div>
        <div><h4>Does the reduced solve give the exact answer?</h4><p>It gives the best answer inside the latent space. Motions the latent space does not contain are lost.</p></div>
        <div><h4>Will learned simulators replace classical ones?</h4><p>Not soon where guarantees matter. And classical solvers still produce most of the training data.</p></div>
      </div>`,
      notes: `<p><b>Rigid or hinged things?</b> PRIO has an articulated variant for objects like the microwave door and the laptop lid.</p>
<p><b>Why 512?</b> K is fixed by the network and shared by all objects.</p>
<p><b>What does Lagrangian mean?</b> The unknowns are attached to the material and move with it (particles, mesh vertices), as opposed to a fixed grid.</p>` },
  ] },
];

// ---------------------------------------------------------------------- build
function build() {
  const root = document.querySelector(".reveal .slides");
  const flat = [];
  for (const sec of SECTIONS) for (const s of sec.slides) flat.push({ sec, s });
  const total = flat.filter((f) => f.sec.key !== "appendix").length;
  const rawMin = flat.reduce((a, f) => a + f.s.minutes, 0), TARGET_MIN = 10;
  for (const f of flat) f.s.minutes = Math.round(f.s.minutes * TARGET_MIN / rawMin * 60) / 60;
  const totalMin = flat.reduce((a, f) => a + f.s.minutes, 0);
  const mmss = (m) => { const t = Math.round(m * 60); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); };
  let t = 0;
  flat.forEach(({ sec, s }, i) => {
    const el = document.createElement("section");
    el.id = s.id;
    el.dataset.section = sec.key;
    el.style.setProperty("--sec", sec.color);
    el.className = [s.cls || "", s.bare ? "bare" : ""].join(" ").trim();
    const bar = s.bare ? "" : '<div class="tb"><h2>' + s.title + '</h2><div class="tag"><i></i>' + sec.tag + "</div></div>";
    const body = s.bare ? s.html : '<div class="body ' + (s.body || "") + '">' + s.html + "</div>";
    const foot = sec.key === "appendix" || i === 0 ? "" : '<div class="deck-foot">' + (i + 1) + " / " + total + "</div>";
    const head = '<p style="font-size:0.9em;color:#555;border-bottom:1px solid #ccc;padding-bottom:6px;margin-bottom:10px"><b>' + sec.name + "</b> · " +
      Math.round(s.minutes * 60) + " s here · planned " + mmss(t) + "–" + mmss(t + s.minutes) + " of " + mmss(totalMin) + "</p>";
    t += s.minutes;
    el.innerHTML = bar + body + foot + '<aside class="notes">' + head + s.notes + "</aside>";
    root.appendChild(el);
    for (const child of Array.from(el.children)) {
      if (child.tagName === "ASIDE") continue;
      renderMathInElement(child, { delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }], throwOnError: false });
    }
  });
  window.__deckMinutes = totalMin;
}

const live = new Map();
function startDemos(slide) {
  for (const [el, d] of live) if (!slide || !slide.contains(el)) { d.destroy(); el.innerHTML = ""; el.style.display = ""; live.delete(el); }
  if (!slide) return;
  for (const el of slide.querySelectorAll("[data-demo]")) {
    if (live.has(el)) continue;
    try { live.set(el, DEMOS[el.dataset.demo](el)); }
    catch (err) { console.error("demo failed", el.dataset.demo, err); el.innerHTML = '<div class="hint">Demo unavailable</div>'; }
  }
}

build();
const deck = new Reveal({
  hash: true, width: 1920, height: 1080, margin: 0, minScale: 0.1, maxScale: 3, center: false,
  controls: true, controlsTutorial: false, controlsLayout: "bottom-right", progress: true, slideNumber: false,
  transition: "fade", transitionSpeed: "fast", backgroundTransition: "none", viewDistance: 2,
  plugins: [RevealNotes],
});
deck.on("slidechanged", (e) => startDemos(e.currentSlide));
deck.initialize().then(() => { startDemos(deck.getCurrentSlide()); window.__deckReady = true; });
window.deck = deck;
