/* A single WebGL context. Reuse linked programs and textures across theme changes. */
(() => {
  'use strict';

  // Projection of the luminous tip, shared by the overlay and the numerical readout.
  function scopeProbe(state,time=state.time) {
    const {tilt,spin,plotting,amount}=state;
    if(!plotting)return [.48*tilt[0]+.3*Math.sin(.36*time),.48*tilt[1]+.3*Math.cos(.43*time)];
    const a=.32*time;
    const phase=.36*Math.sin(.45*time)+(amount-1)*Math.PI;
    const rotate=(x,y,r)=>[x*Math.cos(r)-y*Math.sin(r),x*Math.sin(r)+y*Math.cos(r)];
    const [x,h]=rotate(1.15*Math.sin(3*a+phase),.26*Math.cos(a),spin[0]+tilt[0]*.3);
    const [y,z]=rotate(1.05*Math.sin(2*a),h,spin[1]+tilt[1]*.3);
    return [x/(1-z*.084),y/(1-z*.084)];
  }
  window.scopeProbe=scopeProbe;

  // Reserve the visible controls and allow for the outer edge of a turning object.
  function fullRadius(w,h,kind,foot=0) {
    const bound=[2.02,1,2.09,1.69][kind];
    const clearance=Math.max(.14,(.5-foot)/bound);
    return Math.min(w*.248,h*.227,h*clearance);
  }
  window.portalRadius=fullRadius;
  // The measured range uses page coordinates (top to bottom). Convert it
  // back to the renderer’s bottom-up coordinates after fitting the artwork.
  function fitCover(state,cy,r,h,extent){
    if(!state.heroBounds)return [cy,r];
    const [start,end]=state.heroBounds;
    const half=Math.min(extent*r/h,(end-start)*.5);
    const center=Math.max(start+half,Math.min(end-half,1-cy));
    return [1-center,half*h/extent];
  }
  window.portalFitCover=fitCover;
  function projection(state,w,h){
    const {kind,focus}=state;
    const portrait = w/h < 1.03;
    const cx = portrait ? [.48,.50,.51,.50][kind] : [.73,.68,.725,.718][kind];
    let cy = portrait ? [.408,.405,.412,.404][kind] : [.515,.5,.508,.50][kind];
    const [dx,dy,scale]=state.framing||[0,0,1];
    const x = cx+(.5+dx-cx)*focus;
    // The name, header and scene selector occupy independent safe areas.
    let safeRadius = portrait
      ? Math.min(w*[.251,.26,.231,.26][kind], h*[.153,.17,.134,.159][kind])
      : Math.min(w*[.134,.178,.13,.151][kind], h*[.21,.246,.192,.222][kind]);
    if(portrait&&(kind===2||kind===3)){
      [cy,safeRadius]=fitCover(state,cy,safeRadius,h,kind===2?1.87:1.58);
    }
    if(!portrait&&state.shortScreen)safeRadius*=.88;
    const y = cy+(.5+dy-cy)*focus;
    const immersiveRadius=fullRadius(w,h,kind,state.foot)*scale;
    const radius = safeRadius+(immersiveRadius-safeRadius)*focus;
    return {portrait,x,y,radius};
  }
  window.portalProjection=projection;
  // Return the centre and outer radius of the AZ marker, in drawing-buffer
  // pixels from the top-left. Use the same camera as the active WebGL frame.
  window.portalDotAt=(state,w,h)=>{
    const {sin,cos,min,max}=Math;
    const {kind,time,spin,tilt,density}=state;
    const view=projection(state,w,h);
    const rotate=(x,y,a)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)];
    const point=(x,y,r)=>({x,y,r,kind});
    const az=.99442;
    if(kind===0){
      const {cut:[x,y,scale,turn]}=window.terrainView(state,w,h);
      const r=scale*h;
      return point(x*w+r*cos(az+turn),y*h-r*sin(az+turn),r*.051);
    }
    if(kind===1){
      const {lens:[cx,cy,r,scale],angles:[yaw,,a,strength],flare}=window.irisView(state,w,h,view);
      // Invert the oblique lens transform, including the impulse contraction.
      const k=1+.119*flare-.043*strength;
      const [x,y]=rotate(cos(a-yaw)/k,sin(a-yaw)*scale/k,yaw);
      return point(cx*w+r*(x+.029*tilt[0]),(1-cy)*h-r*(y+.040*tilt[1]),(.021*r+.8)/k);
    }
    const {x,y,radius:r}=view;
    if(kind===2){
      const [u,v,z]=fastener(state),k=r/(1-.084*z);
      return point(x*w+u*k,(1-y)*h-v*k,.168*k);
    }
    const [u,v]=scopeProbe(state),a=az+.16*sin(time*.67)+.23*tilt[0];
    return point(x*w+r*(u+.310*cos(a)),(1-y)*h-r*(v+.310*sin(a)),min(8.6,max(3.3,.041*r/density))*density);
  };
  // The fastener is the last strip of the paper sculpture. Both the shader
  // and the moving dot use this same position before perspective division.
  function fastener({time,spin,tilt}){
    const {cos,sin}=Math;
    const a=.414+.13*sin(.30*time)+.26*sin(spin[0]);
    const h=time*.43+spin[0]*1.4;
    const r=1.06+.15*sin(3*a+h*.48);
    const roll=.48+.28*sin(.47*h)+.38*tilt[1]+spin[1];
    const yaw=-.58+.23*cos(.32*h)+.24*tilt[0]+spin[0]*.55;
    const turn=.44+.11*sin(.53*h);
    const x=r*cos(a),y=r*sin(a),z=.49*sin(2*a+h*.45);
    const y1=cos(roll)*y-sin(roll)*z,z1=sin(roll)*y+cos(roll)*z;
    const x2=cos(yaw)*x-sin(yaw)*z1,z2=sin(yaw)*x+cos(yaw)*z1;
    return [cos(turn)*x2-sin(turn)*y1,sin(turn)*x2+cos(turn)*y1,z2,1];
  }
  const quiet=[.5,.5,10,0];
  function buildRenderer(canvas) {
    const gl = canvas.getContext('webgl2', {
      alpha: false, antialias: true, depth: true, premultipliedAlpha: false,
      powerPreference: 'low-power', preserveDrawingBuffer: false
    });
    if (!gl) return null;
    const source = window.PortalShaders;
    const programs = new Map();
    const textures = [];
    const plain = gl.createVertexArray();

    const waiting=new Map();
    const parallel=gl.getExtension('KHR_parallel_shader_compile');
    const programsByScene=[['mountain','scan'],['iris'],['print'],['scope','rules']];
    function shader(type,code) {
      const obj=gl.createShader(type);
      gl.shaderSource(obj,source.shared+code);
      gl.compileShader(obj);
      return obj;
    }
    function queue(name) {
      if(programs.has(name)||waiting.has(name))return;
      const id=gl.createProgram();
      const vert=shader(gl.VERTEX_SHADER,source[name+'Vertex']||source.screenVertex);
      const frag=shader(gl.FRAGMENT_SHADER,source[name+'Fragment']||source[name]);
      gl.attachShader(id,vert);
      gl.attachShader(id,frag);
      gl.linkProgram(id);
      waiting.set(name,{id,vert,frag});
    }
    function program(name) {
      if(programs.has(name))return programs.get(name);
      queue(name);
      const {id,vert,frag}=waiting.get(name);
      waiting.delete(name);
      const valid=gl.getProgramParameter(id,gl.LINK_STATUS);
      const error=valid?'':[gl.getShaderInfoLog(vert),gl.getShaderInfoLog(frag),gl.getProgramInfoLog(id)].filter(Boolean).join('\n');
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      if(!valid){
        gl.deleteProgram(id);
        throw Error(error||'Unable to compile '+name);
      }
      const loc={};
      const count=gl.getProgramParameter(id,gl.ACTIVE_UNIFORMS);
      for(let i=0;i<count;i++){
        const field=gl.getActiveUniform(id,i).name;
        loc[field]=gl.getUniformLocation(id,field);
      }
      programs.set(name,{id,loc});
      return programs.get(name);
    }
    // Do not synchronously query link status while a driver is compiling.
    let loadingPlate=false;
    function requestPlate(){
      if(loadingPlate)return;
      // The large image and depth map stay off the critical path of Notes.
      loadingPlate=true;
      const source=document.createElement('script');
      source.src='assets/art/strata-data.js';
      source.onerror=()=>{loadingPlate=false;window.portalTerrain=[];};
      document.head.append(source);
    }
    function ready({kind,plotting}) {
      const required=plotting&&kind===3?['lissajous','rules']:programsByScene[kind];
      const keys=kind<=1?required:['background',...required];
      if(kind===0){
        if(!window.portalTerrain){requestPlate();return false;}
        if(window.portalTerrain.length!==2)throw Error('Unable to load the scan');
        if(window.portalTerrain.some(image=>!image.complete))return false;
      }
      if(keys.every(key=>programs.has(key)))return true;
      keys.forEach(queue);
      return !parallel || keys.every(key=>!waiting.has(key)||
        gl.getProgramParameter(waiting.get(key).id,parallel.COMPLETION_STATUS_KHR));
    }
    function preload(){
      if(!parallel||gl.isContextLost())return;
      for(const group of programsByScene)group.forEach(queue);
      queue('background');
      queue('lissajous');
      gl.flush();
    }

    function loadTerrain(){
      if(textures.length)return;
      for(const [i,image] of window.portalTerrain.entries()){
        if(!image.naturalWidth)throw Error('Strata texture unavailable');
        const texture=gl.createTexture();
        gl.activeTexture(gl.TEXTURE0+i);
        gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,i?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR);
        for(const dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]){
          gl.texParameteri(gl.TEXTURE_2D,dir,gl.CLAMP_TO_EDGE);
        }
        if(!i)gl.generateMipmap(gl.TEXTURE_2D);
        textures.push(texture);
      }
    }

    function draw(state) {
      const w = canvas.width, h = canvas.height;
      const { kind, time, tilt, spin, pointer, impulse, focus, density } = state;
      const {portrait,x,y,radius}=projection(state,w,h);
      const uniforms = {
        viewport:[w,h], pivot:[x,y], radius, time, density, tilt, spin,
        pointer, impulse, kind, focus, carrying:state.carrying?1:0, portrait:portrait?1:0,
        echoTap:state.echo||quiet, trailTap:state.trail||quiet,
        amount:state.amount??1, probe:kind===3?scopeProbe(state):[0,0]
      };

      if(kind===2)uniforms.fastener=fastener(state);
      if(kind===1)Object.assign(uniforms,window.irisView(state,w,h,{portrait,x,y,radius}));
      if(kind===0){
        loadTerrain();
        const layout=window.terrainView(state,w,h);
        const cols=Math.max(144,Math.min(680,Math.floor(w/(density*2.7))));
        const rows=Math.min(480,Math.max(108,Math.round(h*1.02/(density*2.7*layout.frame[3]))));
        Object.assign(uniforms,layout,{lattice:[cols,rows],layer:state.layer||0});
      }
      function use(name) {
        const {id,loc}=program(name);
        gl.useProgram(id);
        for(const field in loc) {
          const v = uniforms[field];
          if (field==='kind') gl.uniform1i(loc[field], kind);
          else if (field==='plate'||field==='relief') gl.uniform1i(loc[field],field==='plate'?0:1);
          else if (typeof v==='number') gl.uniform1f(loc[field], v);
          else if (v?.length===2) gl.uniform2fv(loc[field], v);
          else if (v?.length===4) gl.uniform4fv(loc[field], v);
        }
      }

      gl.viewport(0,0,w,h);
      gl.bindVertexArray(plain);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      use(['mountain','iris'][kind]||'background');
      gl.drawArrays(gl.TRIANGLES,0,3);

      if(kind===0 && uniforms.layer>-.999) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
        use('scan');
        gl.drawArrays(gl.POINTS,0,uniforms.lattice[0]*uniforms.lattice[1]);
      }
      if(kind===2) {
        gl.enable(gl.DEPTH_TEST);
        use('print');
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,306,69);
      }
      if(kind===3) {
        gl.enable(gl.BLEND);
        // Screen blend deposits the spot on the phosphor without clipping
        // a long exposure at the intersections of two luminous lines.
        gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);
        if(state.plotting) {
          use('lissajous');
          gl.drawArraysInstanced(gl.POINTS,0,1152,84);
        } else {
          use('scope');
          gl.drawArraysInstanced(gl.POINTS,0,300,360);
        }
        gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
        use('rules');
        gl.drawArrays(gl.TRIANGLES,0,3);
      }
    }
    function destroy() {
      for(const {id,vert,frag} of waiting.values()){
        gl.deleteProgram(id);
        gl.deleteShader(vert);
        gl.deleteShader(frag);
      }
      for (const {id} of programs.values()) gl.deleteProgram(id);
      for(const texture of textures)gl.deleteTexture(texture);
      gl.deleteVertexArray(plain);
    }
    return {draw,destroy,ready,preload};
  }
  window.buildRenderer = buildRenderer;
})();
