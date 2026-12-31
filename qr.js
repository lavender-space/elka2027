// Version 6-L QR code, byte mode. No third-party service receives the join link.
function qrMatrix(value){
  const n=41, dataBytes=136, half=68, ecc=18, bytes=Array.from(new TextEncoder().encode(value));
  if(bytes.length>134)throw Error('Ссылка слишком длинная для QR-кода');
  let bits=[];const add=(v,len)=>{for(let i=len-1;i>=0;i--)bits.push((v>>>i)&1);};add(4,4);add(bytes.length,8);for(const b of bytes)add(b,8);add(0,Math.min(4,dataBytes*8-bits.length));while(bits.length%8)bits.push(0);let dat=[];for(let i=0;i<bits.length;i+=8)dat.push(bits.slice(i,i+8).reduce((a,b)=>a*2+b,0));for(let i=0;dat.length<dataBytes;i++)dat.push(i%2?17:236);
  const multiply=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11d);z^=((y>>>i)&1)*x;}return z;};let divisor=Array(ecc).fill(0);divisor[ecc-1]=1;let root=1;for(let i=0;i<ecc;i++){for(let j=0;j<ecc;j++){divisor[j]=multiply(divisor[j],root);if(j+1<ecc)divisor[j]^=divisor[j+1];}root=multiply(root,2);}
  const rs=d=>{let result=Array(ecc).fill(0);for(const b of d){let factor=b^result.shift();result.push(0);for(let i=0;i<ecc;i++)result[i]^=multiply(divisor[i],factor);}return result;};const blocks=[dat.slice(0,half),dat.slice(half)], codes=[rs(blocks[0]),rs(blocks[1])];let code=[];for(let i=0;i<half;i++)code.push(blocks[0][i],blocks[1][i]);for(let i=0;i<ecc;i++)code.push(codes[0][i],codes[1][i]);
  const m=Array.from({length:n},()=>Array(n).fill(false)), f=Array.from({length:n},()=>Array(n).fill(false));const set=(x,y,d)=>{if(x>=0&&x<n&&y>=0&&y<n){m[y][x]=!!d;f[y][x]=true;}};
  for(let i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0);}for(const [x,y] of [[3,3],[n-4,3],[3,n-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){let d=Math.max(Math.abs(dx),Math.abs(dy));set(x+dx,y+dy,d!==2&&d!==4);}
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(34+dx,34+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
  const formatData=8, rem=(()=>{let r=formatData;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);return r;})();const format=((formatData<<10)|rem)^0x5412;const bit=i=>((format>>>i)&1)!==0;
  for(let i=0;i<=5;i++)set(8,i,bit(i));set(8,7,bit(6));set(8,8,bit(7));set(7,8,bit(8));for(let i=9;i<15;i++)set(14-i,8,bit(i));for(let i=0;i<8;i++)set(n-1-i,8,bit(i));for(let i=8;i<15;i++)set(8,n-15+i,bit(i));set(8,n-8,true);
  let k=0;for(let right=n-1;right>=1;right-=2){if(right===6)right=5;for(let vert=0;vert<n;vert++){let y=((right+1)&2)===0?n-1-vert:vert;for(let j=0;j<2;j++){let x=right-j;if(!f[y][x]){const v=k<code.length*8?((code[k>>>3]>>>(7-(k&7)))&1):0;m[y][x]=!!(v^((x+y)%2===0?1:0));k++;}}}}return m;
}
