import{d,f,l,r,t}from"./GLTFLoader-GT_5oH9g.js";async function a(a,o,s){let c=new r({canvas:a,context:o,alpha:!0,antialias:!1}),n=new l(-13,13,7.3125,-7.3125,.1,80),u=Math.acos(.62);n.position.set(0,.65+40*Math.cos(u),40*Math.sin(u)),n.lookAt(0,.65,0);let e=new f(s);e.needsUpdate=!0;let{scene:i}=await new t().loadAsync(`./art/relief.glb`),p={value:0};i.traverse(f=>{f.isMesh&&(f.material.dispose(),f.material=new d({side:2,uniforms:{map:{value:e},time:p,wind:{value:f.name.includes(`Tissu`)?.068:f.name.includes(`Feuilles`)?.047:0}},vertexShader:`
    varying vec2 uv0;uniform float time,wind;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      uv0=(projectionMatrix*p).xy*.5+.5;
      p.x+=wind*sin(time*2.7+p.y*2.+p.x);
      p.y+=wind*.5*cos(time*2.+p.x*2.);
      gl_Position=projectionMatrix*p;
    }`,fragmentShader:`
    varying vec2 uv0;uniform sampler2D map;
    void main(){
      gl_FragColor=texture2D(map,uv0);
      if(gl_FragColor.a<.5)discard;
    }`}))}),c.setSize(1280,720,!1);let m=performance.now(),h=0;return{draw(d){p.value=d;let f=performance.now();return f-m>42&&f-m<1500?h++:h=Math.max(0,h-1),h===18&&c.setSize(960,540,!1),m=f,h>45||o.isContextLost()?!1:(c.render(i,n),!0)},dispose(){i.traverse(d=>{d.isMesh&&(d.geometry.dispose(),d.material.dispose())}),e.dispose(),c.dispose()}}}export{a as makeRelief};