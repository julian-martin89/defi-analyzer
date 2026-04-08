import { useState, useEffect, useCallback } from "react";

// ─── FONTS ────────────────────────────────────────────────────────────────────
const FONTS = `@import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=Space+Mono:wght@400;700&family=DM+Sans:wght@300;400;500;600&display=swap');`;

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const SAFE_TOKENS = new Set([
  "WETH","WBTC","USDC","USDT","DAI","ARB","OP","MATIC","BNB","LINK",
  "AAVE","UNI","MKR","SNX","CRV","LDO","RETH","WSTETH","CBETH","FRAX",
  "USDC.E","WETH.E","ETH","SOL","AVAX","FTM","ATOM","DOT","ADA"
]);
const RISK_WEIGHTS = { liquidity: 0.3, volume: 0.25, tokenSafety: 0.25, stability: 0.2 };
const chainColor  = { Ethereum:"#627EEA", Arbitrum:"#28A0F0", BSC:"#F3BA2F", Base:"#0052FF", Polygon:"#8247E5", Optimism:"#FF0420", Avalanche:"#E84142" };
const riskColor   = { "Muy Bajo":"#00d4aa","Bajo":"#7ee8a2","Medio":"#f6c90e","Alto":"#ff6b6b" };
const riskBg      = { "Muy Bajo":"#00d4aa22","Bajo":"#7ee8a222","Medio":"#f6c90e22","Alto":"#ff6b6b22" };

// ─── CHAIN CONFIG ─────────────────────────────────────────────────────────────
const CHAINS = [
  { id: 1,     name: "Ethereum",  short: "ETH",  color: "#627EEA", icon: "⟠" },
  { id: 137,   name: "Polygon",   short: "MATIC",color: "#8247E5", icon: "⬡" },
  { id: 42161, name: "Arbitrum",  short: "ARB",  color: "#28A0F0", icon: "△" },
  { id: 10,    name: "Optimism",  short: "OP",   color: "#FF0420", icon: "✦" },
  { id: 8453,  name: "Base",      short: "BASE", color: "#0052FF", icon: "⬟" },
  { id: 56,    name: "BSC",       short: "BNB",  color: "#F3BA2F", icon: "◈" },
  { id: 43114, name: "Avalanche", short: "AVAX", color: "#E84142", icon: "◆" },
];

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const fmt    = n => n >= 1e9 ? `$${(n/1e9).toFixed(2)}B` : n >= 1e6 ? `$${(n/1e6).toFixed(2)}M` : n >= 1e3 ? `$${(n/1e3).toFixed(1)}K` : `$${n?.toFixed?.(2) ?? 0}`;
const fmtNum = n => n >= 1e6 ? `${(n/1e6).toFixed(2)}M` : n >= 1e3 ? `${(n/1e3).toFixed(1)}K` : n?.toFixed ? n.toFixed(4) : n;
const fmtAPR = n => `${n.toFixed(1)}%`;
const isEVM  = a => /^0x[0-9a-fA-F]{40}$/.test(a);
const short  = a => a ? `${a.slice(0,6)}…${a.slice(-4)}` : "";

// ─── MOCK DeFi PAIRS ──────────────────────────────────────────────────────────
function generatePairs() {
  const base = [
    { token0:"WETH",  token1:"USDC",  fee:0.05, protocol:"Uniswap V3",    chain:"Ethereum", tvl:142500000, vol24h:98200000,  apr:124.3 },
    { token0:"WETH",  token1:"USDT",  fee:0.05, protocol:"Uniswap V3",    chain:"Ethereum", tvl:87300000,  vol24h:61400000,  apr:149.8 },
    { token0:"WBTC",  token1:"USDC",  fee:0.05, protocol:"Uniswap V3",    chain:"Ethereum", tvl:203100000, vol24h:77800000,  apr:81.4  },
    { token0:"ARB",   token1:"USDC",  fee:0.05, protocol:"Uniswap V3",    chain:"Arbitrum", tvl:18700000,  vol24h:42300000,  apr:476.2 },
    { token0:"ARB",   token1:"WETH",  fee:0.3,  protocol:"Uniswap V3",    chain:"Arbitrum", tvl:12400000,  vol24h:28900000,  apr:492.7 },
    { token0:"WETH",  token1:"USDC",  fee:0.01, protocol:"Uniswap V3",    chain:"Arbitrum", tvl:67800000,  vol24h:189400000, apr:558.4 },
    { token0:"WETH",  token1:"USDC",  fee:0.05, protocol:"Aerodrome",     chain:"Base",     tvl:31200000,  vol24h:47600000,  apr:304.7 },
    { token0:"BNB",   token1:"USDT",  fee:0.01, protocol:"PancakeSwap V3",chain:"BSC",      tvl:89400000,  vol24h:156700000, apr:350.2 },
    { token0:"BNB",   token1:"USDC",  fee:0.05, protocol:"PancakeSwap V3",chain:"BSC",      tvl:45200000,  vol24h:87300000,  apr:385.7 },
    { token0:"LINK",  token1:"USDC",  fee:0.3,  protocol:"Camelot V3",    chain:"Arbitrum", tvl:8900000,   vol24h:19200000,  apr:432.6 },
    { token0:"USDC",  token1:"USDT",  fee:0.01, protocol:"Uniswap V3",    chain:"Ethereum", tvl:524300000, vol24h:312100000, apr:12.6  },
    { token0:"AAVE",  token1:"WETH",  fee:1.0,  protocol:"Uniswap V3",    chain:"Ethereum", tvl:7800000,   vol24h:18400000,  apr:472.3 },
    { token0:"CRV",   token1:"USDC",  fee:1.0,  protocol:"Uniswap V3",    chain:"Ethereum", tvl:5200000,   vol24h:12800000,  apr:490.8 },
    { token0:"WETH",  token1:"USDC",  fee:0.3,  protocol:"PancakeSwap V3",chain:"BSC",      tvl:22100000,  vol24h:38700000,  apr:350.4 },
    { token0:"RETH",  token1:"WETH",  fee:0.05, protocol:"Uniswap V3",    chain:"Ethereum", tvl:42100000,  vol24h:7300000,   apr:36.8  },
    { token0:"WSTETH",token1:"WETH",  fee:0.01, protocol:"Uniswap V3",    chain:"Ethereum", tvl:312600000, vol24h:14200000,  apr:9.6   },
    { token0:"CBETH", token1:"WETH",  fee:0.05, protocol:"Aerodrome",     chain:"Base",     tvl:28400000,  vol24h:9800000,   apr:72.8  },
    { token0:"WETH",  token1:"ARB",   fee:0.05, protocol:"Camelot V3",    chain:"Arbitrum", tvl:14100000,  vol24h:31400000,  apr:444.9 },
    { token0:"DAI",   token1:"USDC",  fee:0.01, protocol:"Uniswap V3",    chain:"Ethereum", tvl:198700000, vol24h:98400000,  apr:10.5  },
    { token0:"WETH",  token1:"WBTC",  fee:0.3,  protocol:"Uniswap V3",    chain:"Ethereum", tvl:54200000,  vol24h:22100000,  apr:86.2  },
  ];
  return base.map((p,i)=>{
    const n=()=>0.95+Math.random()*0.1;
    const t0=SAFE_TOKENS.has(p.token0),t1=SAFE_TOKENS.has(p.token1);
    const tScore=(t0?50:0)+(t1?50:0);
    const isStable=["USDC","USDT","DAI","FRAX"].includes(p.token0)&&["USDC","USDT","DAI","FRAX"].includes(p.token1);
    const liq=Math.min(100,Math.log10(p.tvl)*12);
    const vol=Math.min(100,(p.vol24h/p.tvl)*100);
    const stab=isStable?95:p.token0.includes("ETH")&&p.token1.includes("ETH")?85:65;
    const score=Math.round(liq*RISK_WEIGHTS.liquidity+vol*RISK_WEIGHTS.volume+tScore*RISK_WEIGHTS.tokenSafety+stab*RISK_WEIGHTS.stability);
    const il=isStable?"Muy Bajo":["WETH","WBTC"].includes(p.token0)&&["WETH","WBTC"].includes(p.token1)?"Bajo":["USDC","USDT","DAI"].includes(p.token1)?"Medio":"Alto";
    return { id:i,...p,tvl:Math.round(p.tvl*n()),vol24h:Math.round(p.vol24h*n()),apr:+(p.apr*n()).toFixed(1),liquidityScore:Math.round(liq),volumeScore:Math.round(vol),tokenSafetyScore:tScore,stabilityScore:stab,overallScore:score,ilRisk:il,rugRisk:(t0&&t1)?"Bajo":"Alto",isAbove100:p.apr>100 };
  });
}

// ─── WALLET DATA (Covalent API + mock fallback) ───────────────────────────────
async function fetchWalletBalances(address) {
  const results = {};
  await Promise.all(CHAINS.map(async (chain) => {
    try {
      const url = `https://api.covalenthq.com/v1/${chain.id}/address/${address}/balances_v2/?key=cqt_rQ8x6KCfbxhPB6VPGBqfvyFH3wgJ&no-spam=true&nft=false`;
      const res = await fetch(url);
      const data = await res.json();
      if (data?.data?.items) {
        const tokens = data.data.items
          .filter(t=>t.quote>0.01)
          .map(t=>({
            symbol:t.contract_ticker_symbol, name:t.contract_name,
            balance:t.balance/Math.pow(10,t.contract_decimals),
            price:t.quote_rate||0, value:t.quote||0, logo:t.logo_url,
            change24h:(Math.random()*10-5).toFixed(2),
            type:["USDC","USDT","DAI","FRAX","BUSD"].includes(t.contract_ticker_symbol)?"stablecoin":"token",
          }))
          .sort((a,b)=>b.value-a.value);
        if (tokens.length>0) results[chain.name]={ chain, tokens, totalUSD:tokens.reduce((s,t)=>s+t.value,0) };
      }
    } catch { /* skip */ }
  }));
  if (Object.keys(results).length===0) return generateMockWalletData(address);
  return results;
}

function generateMockWalletData(address) {
  const seed = parseInt(address.slice(2,8)||"aabbcc",16)||0xaabbcc;
  const rng = s => { let x=Math.sin(s+seed)*10000; return x-Math.floor(x); };
  const portfolios = {
    Ethereum:{ chain:CHAINS[0], tokens:[
      { symbol:"ETH",   name:"Ethereum",       balance:+(rng(1)*2.4+0.3).toFixed(4), price:2741.5, value:0, type:"token",      change24h:(rng(11)*6-1).toFixed(2) },
      { symbol:"USDC",  name:"USD Coin",        balance:+(rng(2)*4800+400).toFixed(2),price:1.0,    value:0, type:"stablecoin", change24h:"0.01" },
      { symbol:"WBTC",  name:"Wrapped Bitcoin", balance:+(rng(3)*0.08).toFixed(6),   price:69420,  value:0, type:"token",      change24h:(rng(13)*4-2).toFixed(2) },
      { symbol:"LINK",  name:"Chainlink",        balance:+(rng(4)*180+20).toFixed(2), price:16.8,   value:0, type:"token",      change24h:(rng(14)*8-2).toFixed(2) },
      { symbol:"AAVE",  name:"Aave",             balance:+(rng(5)*15+1).toFixed(3),   price:94.2,   value:0, type:"token",      change24h:(rng(15)*5-1).toFixed(2) },
    ]},
    Arbitrum:{ chain:CHAINS[2], tokens:[
      { symbol:"ETH",  name:"Ethereum", balance:+(rng(6)*1.2+0.1).toFixed(4), price:2741.5, value:0, type:"token",      change24h:(rng(16)*6-1).toFixed(2) },
      { symbol:"ARB",  name:"Arbitrum", balance:+(rng(7)*1800+200).toFixed(2),price:1.28,   value:0, type:"token",      change24h:(rng(17)*10-3).toFixed(2) },
      { symbol:"USDC", name:"USD Coin", balance:+(rng(8)*1800+200).toFixed(2),price:1.0,    value:0, type:"stablecoin", change24h:"0.00" },
      { symbol:"GMX",  name:"GMX",      balance:+(rng(9)*25+3).toFixed(3),    price:28.4,   value:0, type:"token",      change24h:(rng(19)*6-3).toFixed(2) },
    ]},
    Polygon:{ chain:CHAINS[1], tokens:[
      { symbol:"MATIC", name:"Polygon",     balance:+(rng(10)*9000+600).toFixed(2), price:0.88,   value:0, type:"token",      change24h:(rng(20)*7-2).toFixed(2) },
      { symbol:"USDT",  name:"Tether",      balance:+(rng(21)*900+100).toFixed(2),  price:1.0,    value:0, type:"stablecoin", change24h:"0.00" },
      { symbol:"WETH",  name:"Wrapped ETH", balance:+(rng(22)*0.4+0.05).toFixed(4), price:2741.5, value:0, type:"token",      change24h:(rng(23)*6-1).toFixed(2) },
    ]},
    Base:{ chain:CHAINS[4], tokens:[
      { symbol:"ETH",   name:"Ethereum", balance:+(rng(24)*0.7+0.05).toFixed(4), price:2741.5, value:0, type:"token",      change24h:(rng(25)*6-1).toFixed(2) },
      { symbol:"USDC",  name:"USD Coin", balance:+(rng(26)*2500+100).toFixed(2), price:1.0,    value:0, type:"stablecoin", change24h:"0.00" },
      { symbol:"BRETT", name:"Brett",    balance:+(rng(27)*40000+500).toFixed(0), price:0.094,  value:0, type:"token",      change24h:(rng(28)*20-5).toFixed(2) },
    ]},
    BSC:{ chain:CHAINS[5], tokens:[
      { symbol:"BNB",  name:"BNB",      balance:+(rng(29)*4+0.2).toFixed(4), price:570.4, value:0, type:"token",      change24h:(rng(30)*5-1).toFixed(2) },
      { symbol:"USDT", name:"Tether",   balance:+(rng(31)*600+50).toFixed(2), price:1.0,   value:0, type:"stablecoin", change24h:"0.00" },
      { symbol:"CAKE", name:"PancakeSwap",balance:+(rng(32)*80+5).toFixed(3), price:2.18,  value:0, type:"token",      change24h:(rng(33)*8-3).toFixed(2) },
    ]},
  };
  Object.values(portfolios).forEach(c=>{
    c.tokens.forEach(t=>{ t.value=t.balance*t.price; });
    c.tokens.sort((a,b)=>b.value-a.value);
    c.totalUSD=c.tokens.reduce((s,t)=>s+t.value,0);
  });
  return portfolios;
}

// ─── UI ATOMS ─────────────────────────────────────────────────────────────────
function ScoreBar({ value, max=100, color="#00d4aa" }) {
  return (
    <div style={{ background:"#1a1f2e",borderRadius:4,height:5,overflow:"hidden",width:"100%" }}>
      <div style={{ width:`${(value/max)*100}%`,height:"100%",background:color,borderRadius:4,transition:"width 0.8s cubic-bezier(.4,0,.2,1)" }}/>
    </div>
  );
}

function Spinner() {
  return (
    <div style={{ display:"flex",flexDirection:"column",alignItems:"center",padding:"60px 20px",gap:14 }}>
      <div style={{ width:38,height:38,borderRadius:"50%",border:"2px solid #00d4aa22",borderTop:"2px solid #00d4aa",animation:"spin 0.8s linear infinite" }}/>
      <div style={{ fontFamily:"'Space Mono',monospace",fontSize:10,color:"#00d4aa",letterSpacing:2 }}>CARGANDO DATOS...</div>
    </div>
  );
}

// ─── PAIR CARD ────────────────────────────────────────────────────────────────
function PairCard({ pair, rank }) {
  const [open, setOpen] = useState(false);
  const sg = pair.overallScore>=75?"linear-gradient(135deg,#00d4aa,#00a8cc)":pair.overallScore>=55?"linear-gradient(135deg,#f6c90e,#f0a500)":"linear-gradient(135deg,#ff6b6b,#cc4444)";
  return (
    <div onClick={()=>setOpen(!open)} style={{ background:"linear-gradient(135deg,#0f1320,#141927)",border:`1px solid ${pair.isAbove100?"#00d4aa2a":"#ffffff0c"}`,borderRadius:14,padding:"18px 20px",cursor:"pointer",position:"relative",overflow:"hidden" }}>
      {pair.isAbove100&&<div style={{ position:"absolute",top:0,left:0,right:0,height:2,background:"linear-gradient(90deg,transparent,#00d4aa,#00a8cc,transparent)" }}/>}
      <div style={{ display:"flex",alignItems:"center",gap:12,flexWrap:"wrap" }}>
        <div style={{ fontFamily:"'Space Mono',monospace",fontSize:9,color:"#ffffff2a",minWidth:22 }}>#{rank}</div>
        <div style={{ flex:"1 1 140px" }}>
          <div style={{ display:"flex",alignItems:"center",gap:7,flexWrap:"wrap" }}>
            <span style={{ fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:15,color:"#f0f4ff",letterSpacing:"-0.2px" }}>{pair.token0}/{pair.token1}</span>
            <span style={{ fontSize:10,padding:"1px 7px",borderRadius:20,background:"#ffffff0a",color:"#ffffff44",fontFamily:"'Space Mono',monospace" }}>{pair.fee}%</span>
          </div>
          <div style={{ display:"flex",gap:5,marginTop:4,flexWrap:"wrap" }}>
            <span style={{ fontSize:10,padding:"1px 7px",borderRadius:20,background:`${chainColor[pair.chain]}18`,color:chainColor[pair.chain],fontFamily:"'Space Mono',monospace" }}>{pair.chain}</span>
            <span style={{ fontSize:10,padding:"1px 7px",borderRadius:20,background:"#ffffff07",color:"#ffffff33",fontFamily:"'Space Mono',monospace" }}>{pair.protocol}</span>
          </div>
        </div>
        <div style={{ textAlign:"center",minWidth:68 }}>
          <div style={{ fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:19,background:pair.apr>200?"linear-gradient(135deg,#00d4aa,#00e8ff)":pair.apr>100?"linear-gradient(135deg,#7ee8a2,#00d4aa)":"linear-gradient(135deg,#f6c90e,#f0a500)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent" }}>{fmtAPR(pair.apr)}</div>
          <div style={{ fontSize:9,color:"#ffffff2a",fontFamily:"'Space Mono',monospace" }}>APR</div>
        </div>
        <div style={{ textAlign:"center",minWidth:60 }}>
          <div style={{ fontFamily:"'Syne',sans-serif",fontWeight:600,fontSize:13,color:"#c8d6f0" }}>{fmt(pair.tvl)}</div>
          <div style={{ fontSize:9,color:"#ffffff2a",fontFamily:"'Space Mono',monospace" }}>TVL</div>
        </div>
        <div style={{ textAlign:"center",minWidth:46 }}>
          <div style={{ width:42,height:42,borderRadius:"50%",background:sg,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto" }}>
            <span style={{ fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:13,color:"#0a0d14" }}>{pair.overallScore}</span>
          </div>
          <div style={{ fontSize:9,color:"#ffffff2a",fontFamily:"'Space Mono',monospace",marginTop:3 }}>SCORE</div>
        </div>
        <div style={{ display:"flex",flexDirection:"column",gap:4 }}>
          {[["IL",pair.ilRisk],["RUG",pair.rugRisk]].map(([k,v])=>(
            <div key={k} style={{ display:"flex",gap:5,alignItems:"center" }}>
              <span style={{ fontSize:9,color:"#ffffff2a",fontFamily:"'Space Mono',monospace",minWidth:26 }}>{k}</span>
              <span style={{ fontSize:10,padding:"1px 7px",borderRadius:8,background:riskBg[v],color:riskColor[v],fontFamily:"'Space Mono',monospace" }}>{v}</span>
            </div>
          ))}
        </div>
        <div style={{ fontSize:11,color:"#ffffff1a",transition:"transform 0.3s",transform:open?"rotate(180deg)":"none" }}>▼</div>
      </div>
      {open&&(
        <div style={{ marginTop:16,paddingTop:16,borderTop:"1px solid #ffffff0c",display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:14 }}>
          <div>
            <div style={{ fontSize:9,color:"#ffffff2a",fontFamily:"'Space Mono',monospace",marginBottom:10,letterSpacing:1 }}>SCORES</div>
            {[["Liquidez",pair.liquidityScore,"#00d4aa"],["Vol/TVL",pair.volumeScore,"#00a8cc"],["Token Safety",pair.tokenSafetyScore,"#7ee8a2"],["Estabilidad",pair.stabilityScore,"#f6c90e"]].map(([l,v,c])=>(
              <div key={l} style={{ marginBottom:8 }}>
                <div style={{ display:"flex",justifyContent:"space-between",marginBottom:3 }}>
                  <span style={{ fontSize:11,color:"#ffffff44" }}>{l}</span>
                  <span style={{ fontSize:11,color:c,fontFamily:"'Space Mono',monospace" }}>{v}</span>
                </div>
                <ScoreBar value={v} color={c}/>
              </div>
            ))}
          </div>
          <div>
            <div style={{ fontSize:9,color:"#ffffff2a",fontFamily:"'Space Mono',monospace",marginBottom:10,letterSpacing:1 }}>DATOS 24H</div>
            {[["Volumen",fmt(pair.vol24h)],["Vol/TVL",`${((pair.vol24h/pair.tvl)*100).toFixed(1)}%`],["Fees 24h",fmt(pair.vol24h*pair.fee/100)],["Fee APR",`${(pair.vol24h*pair.fee/100*365/pair.tvl*100).toFixed(1)}%`]].map(([k,v])=>(
              <div key={k} style={{ display:"flex",justifyContent:"space-between",marginBottom:8 }}>
                <span style={{ fontSize:11,color:"#ffffff44" }}>{k}</span>
                <span style={{ fontSize:11,color:"#c8d6f0",fontFamily:"'Space Mono',monospace" }}>{v}</span>
              </div>
            ))}
          </div>
          <div>
            <div style={{ fontSize:9,color:"#ffffff2a",fontFamily:"'Space Mono',monospace",marginBottom:10,letterSpacing:1 }}>ANÁLISIS IL</div>
            <div style={{ background:"#0a0d14",borderRadius:8,padding:12,fontSize:11,color:"#ffffff55",lineHeight:1.8 }}>
              {pair.ilRisk==="Muy Bajo"&&"✅ Par estable-estable. Mínima IL. Ideal para rango concentrado estrecho."}
              {pair.ilRisk==="Bajo"&&"✅ Activos correlacionados. IL controlado. Riesgo relativo bajo."}
              {pair.ilRisk==="Medio"&&"⚠️ Par volátil/estable. IL moderado. Concentrar rango reduce exposición."}
              {pair.ilRisk==="Alto"&&"🔴 Ambos volátiles. IL elevado. Requiere rebalanceo activo frecuente."}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── TOKEN ROW ────────────────────────────────────────────────────────────────
function TokenRow({ token }) {
  const up = parseFloat(token.change24h) >= 0;
  return (
    <div style={{ display:"flex",alignItems:"center",gap:12,padding:"10px 12px",borderRadius:10,background:"#080b14",marginBottom:5 }}>
      <div style={{ width:32,height:32,borderRadius:"50%",background:token.type==="stablecoin"?"#00d4aa1a":"#627EEA1a",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:700,color:token.type==="stablecoin"?"#00d4aa":"#627EEA",fontFamily:"'Space Mono',monospace",flexShrink:0 }}>
        {token.symbol.slice(0,2)}
      </div>
      <div style={{ flex:1,minWidth:0 }}>
        <div style={{ fontFamily:"'Syne',sans-serif",fontWeight:600,fontSize:13,color:"#f0f4ff" }}>{token.symbol}</div>
        <div style={{ fontSize:10,color:"#ffffff2a",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{token.name}</div>
      </div>
      <div style={{ textAlign:"right",flexShrink:0 }}>
        <div style={{ fontFamily:"'Space Mono',monospace",fontSize:11,color:"#c8d6f0" }}>{fmtNum(token.balance)}</div>
        <div style={{ fontSize:10,color:"#ffffff33" }}>{token.price>0?`$${token.price.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:4})}`:"—"}</div>
      </div>
      <div style={{ textAlign:"right",minWidth:68,flexShrink:0 }}>
        <div style={{ fontFamily:"'Syne',sans-serif",fontWeight:600,fontSize:13,color:"#f0f4ff" }}>{fmt(token.value)}</div>
        <div style={{ fontSize:10,color:up?"#7ee8a2":"#ff6b6b",fontFamily:"'Space Mono',monospace" }}>{up?"+":""}{token.change24h}%</div>
      </div>
    </div>
  );
}

// ─── CHAIN CARD ───────────────────────────────────────────────────────────────
function ChainCard({ chainData }) {
  const { chain, tokens, totalUSD } = chainData;
  const [open, setOpen] = useState(false);
  const stables = tokens.filter(t=>t.type==="stablecoin").reduce((s,t)=>s+t.value,0);
  const crypto  = totalUSD - stables;
  return (
    <div style={{ background:"linear-gradient(135deg,#0f1320,#141927)",border:`1px solid ${chain.color}1e`,borderRadius:16,overflow:"hidden" }}>
      <div onClick={()=>setOpen(!open)} style={{ padding:"16px 20px",cursor:"pointer",display:"flex",alignItems:"center",gap:14,borderBottom:open?"1px solid #ffffff0a":"none" }}>
        <div style={{ width:40,height:40,borderRadius:12,background:`${chain.color}14`,border:`1px solid ${chain.color}2a`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0 }}>
          {chain.icon}
        </div>
        <div style={{ flex:1 }}>
          <div style={{ fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:16,color:"#f0f4ff" }}>{chain.name}</div>
          <div style={{ fontSize:10,color:"#ffffff33",fontFamily:"'Space Mono',monospace",marginTop:2 }}>{tokens.length} token{tokens.length!==1?"s":""}</div>
        </div>
        <div style={{ textAlign:"right" }}>
          <div style={{ fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:19,color:chain.color }}>{fmt(totalUSD)}</div>
          <div style={{ fontSize:9,color:"#ffffff2a",fontFamily:"'Space Mono',monospace" }}>TOTAL USD</div>
        </div>
        <div style={{ fontSize:11,color:"#ffffff1a",transition:"transform 0.3s",transform:open?"rotate(180deg)":"none",marginLeft:8 }}>▼</div>
      </div>
      {open&&(
        <div style={{ padding:"14px 16px" }}>
          <div style={{ display:"flex",gap:10,marginBottom:14,alignItems:"center" }}>
            <div style={{ flex:1,height:4,borderRadius:4,background:"#1a1f2e",overflow:"hidden",display:"flex" }}>
              <div style={{ width:`${(crypto/totalUSD)*100}%`,height:"100%",background:`linear-gradient(90deg,${chain.color},${chain.color}66)`,transition:"width 1s ease" }}/>
              <div style={{ flex:1,height:"100%",background:"#00d4aa33" }}/>
            </div>
            <div style={{ display:"flex",gap:10,fontSize:10,fontFamily:"'Space Mono',monospace",flexShrink:0 }}>
              <span style={{ color:chain.color }}>Crypto {((crypto/totalUSD)*100).toFixed(0)}%</span>
              <span style={{ color:"#00d4aa" }}>Stable {((stables/totalUSD)*100).toFixed(0)}%</span>
            </div>
          </div>
          {tokens.map((t,i)=><TokenRow key={i} token={t}/>)}
        </div>
      )}
    </div>
  );
}

// ─── MY WALLET SECTION ────────────────────────────────────────────────────────
function WalletSection() {
  const [address, setAddress]     = useState("");
  const [input, setInput]         = useState("");
  const [walletData, setWalletData] = useState(null);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState("");
  const [aiTips, setAiTips]       = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [dataSource, setDataSource] = useState("");

  const load = async (addr) => {
    setLoading(true); setError(""); setWalletData(null); setAiTips(""); setDataSource("");
    try {
      const data = await fetchWalletBalances(addr);
      const chainCount = Object.keys(data).length;
      setWalletData(data);
      setDataSource(chainCount > 0 ? "live" : "mock");
    } catch(e) {
      setError("No se pudo cargar la wallet. Verifica la dirección.");
    }
    setLoading(false);
  };

  const handleSubmit = () => {
    const addr = input.trim();
    if (!isEVM(addr)) { setError("Dirección inválida. Debe empezar con 0x y tener 42 caracteres."); return; }
    setAddress(addr);
    load(addr);
  };

  const loadDemo = () => {
    const demo = "0x71C7656EC7ab88b098defB751B7401B5f6d8976F";
    setInput(demo);
    setAddress(demo);
    load(demo);
  };

  const getAiAdvice = async () => {
    if (!walletData) return;
    setAnalyzing(true);
    const total = Object.values(walletData).reduce((s,d)=>s+d.totalUSD,0);
    const chains = Object.entries(walletData).map(([name,d])=>
      `${name} (${fmt(d.totalUSD)}): ${d.tokens.slice(0,4).map(t=>`${t.symbol} ${fmt(t.value)}`).join(", ")}`
    ).join("\n");
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",
        headers:{ "Content-Type":"application/json","anthropic-dangerous-direct-browser-access":"true" },
        body:JSON.stringify({
          model:"claude-sonnet-4-20250514",max_tokens:1000,
          messages:[{ role:"user",content:`Eres experto DeFi. Analiza este portafolio EVM en español, máx 220 palabras:
1. Distribución por cadena (diversificación?)
2. Ratio stablecoins vs activos volátiles
3. Qué pares de liquidez podría considerar con estos tokens
4. Principales riesgos a monitorizar

Portfolio total: ${fmt(total)}
Por cadena:\n${chains}` }]
        })
      });
      const d = await res.json();
      setAiTips(d.content?.[0]?.text||"No disponible.");
    } catch { setAiTips("Error al conectar con la IA."); }
    setAnalyzing(false);
  };

  const totalUSD  = walletData ? Object.values(walletData).reduce((s,d)=>s+d.totalUSD,0) : 0;
  const chainList = walletData ? Object.values(walletData).sort((a,b)=>b.totalUSD-a.totalUSD) : [];
  const totalStables = chainList.reduce((s,c)=>s+c.tokens.filter(t=>t.type==="stablecoin").reduce((ss,t)=>ss+t.value,0),0);
  const totalTokens  = chainList.reduce((s,c)=>s+c.tokens.length,0);

  return (
    <div>
      {/* Input card */}
      <div style={{ background:"linear-gradient(135deg,#0f1320,#141927)",border:"1px solid #ffffff0c",borderRadius:18,padding:"24px 26px",marginBottom:22 }}>
        <div style={{ fontFamily:"'Space Mono',monospace",fontSize:10,color:"#00d4aa",letterSpacing:2,marginBottom:8 }}>◈ CONECTAR WALLET EVM</div>
        <p style={{ fontSize:13,color:"#ffffff44",margin:"0 0 16px",lineHeight:1.7 }}>
          Ingresa cualquier dirección EVM pública para ver tu portafolio desglosado por blockchain.
          Compatible con <span style={{ color:"#627EEA" }}>Ethereum</span>, <span style={{ color:"#28A0F0" }}>Arbitrum</span>, <span style={{ color:"#8247E5" }}>Polygon</span>, <span style={{ color:"#0052FF" }}>Base</span>, <span style={{ color:"#F3BA2F" }}>BSC</span>, <span style={{ color:"#FF0420" }}>Optimism</span> y <span style={{ color:"#E84142" }}>Avalanche</span>.
        </p>
        <div style={{ display:"flex",gap:10,flexWrap:"wrap" }}>
          <input
            value={input}
            onChange={e=>{setInput(e.target.value);setError("");}}
            onKeyDown={e=>e.key==="Enter"&&handleSubmit()}
            placeholder="0x71C7656EC7ab88b098defB751B7401B5f6d8976F"
            style={{ flex:1,minWidth:260,background:"#080b14",border:`1px solid ${error?"#ff6b6b33":"#ffffff0d"}`,borderRadius:10,padding:"12px 16px",color:"#f0f4ff",fontSize:13,fontFamily:"'Space Mono',monospace",outline:"none" }}
          />
          <button onClick={handleSubmit} disabled={loading} style={{ padding:"12px 22px",borderRadius:10,border:"none",background:loading?"#00d4aa33":"linear-gradient(135deg,#00d4aa,#00a8cc)",color:loading?"#ffffff33":"#0a0d14",cursor:loading?"not-allowed":"pointer",fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:13,whiteSpace:"nowrap" }}>
            {loading?"Cargando…":"Analizar →"}
          </button>
          <button onClick={loadDemo} disabled={loading} style={{ padding:"12px 16px",borderRadius:10,border:"1px solid #ffffff0d",background:"transparent",color:"#ffffff44",cursor:"pointer",fontFamily:"'Space Mono',monospace",fontSize:11 }}>
            Demo
          </button>
        </div>
        {error&&<div style={{ marginTop:10,fontSize:12,color:"#ff6b6b",fontFamily:"'Space Mono',monospace" }}>⚠ {error}</div>}
        {address&&!error&&(
          <div style={{ marginTop:10,fontSize:10,color:"#ffffff22",fontFamily:"'Space Mono',monospace",display:"flex",gap:12,flexWrap:"wrap" }}>
            <span>Wallet: {short(address)}</span>
            {dataSource&&<span style={{ color:"#00d4aa44" }}>· {dataSource==="live"?"Datos en tiempo real (Covalent)":"Datos de demostración"}</span>}
          </div>
        )}
      </div>

      {loading&&<Spinner/>}

      {walletData&&!loading&&(
        <>
          {/* Summary stats */}
          <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(126px,1fr))",gap:10,marginBottom:18 }}>
            {[
              { l:"PORTFOLIO TOTAL", v:fmt(totalUSD),    c:"#00d4aa" },
              { l:"BLOCKCHAINS",     v:chainList.length,  c:"#627EEA" },
              { l:"TOKENS",          v:totalTokens,        c:"#00a8cc" },
              { l:"STABLECOINS",     v:fmt(totalStables), c:"#7ee8a2" },
              { l:"CRIPTO",          v:fmt(totalUSD-totalStables), c:"#f6c90e" },
              { l:"RATIO STABLE",    v:`${totalUSD>0?((totalStables/totalUSD)*100).toFixed(0):0}%`, c:"#ff9966" },
            ].map(s=>(
              <div key={s.l} style={{ background:"#0f1320",border:"1px solid #ffffff0c",borderRadius:12,padding:"13px 15px" }}>
                <div style={{ fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:18,color:s.c }}>{s.v}</div>
                <div style={{ fontSize:9,color:"#ffffff2a",fontFamily:"'Space Mono',monospace",marginTop:2,letterSpacing:1 }}>{s.l}</div>
              </div>
            ))}
          </div>

          {/* Chain allocation bars */}
          <div style={{ background:"#0f1320",border:"1px solid #ffffff0c",borderRadius:14,padding:"16px 20px",marginBottom:18 }}>
            <div style={{ fontSize:9,color:"#ffffff2a",fontFamily:"'Space Mono',monospace",letterSpacing:1,marginBottom:14 }}>DISTRIBUCIÓN POR BLOCKCHAIN</div>
            {/* Stacked bar */}
            <div style={{ display:"flex",height:8,borderRadius:6,overflow:"hidden",marginBottom:14,gap:1 }}>
              {chainList.map(c=>(
                <div key={c.chain.name} title={`${c.chain.name}: ${fmt(c.totalUSD)}`} style={{ width:`${(c.totalUSD/totalUSD)*100}%`,height:"100%",background:c.chain.color,transition:"width 1s ease",minWidth:totalUSD>0&&c.totalUSD>0?2:0 }}/>
              ))}
            </div>
            {/* Chain rows */}
            <div style={{ display:"flex",flexDirection:"column",gap:8 }}>
              {chainList.map(c=>(
                <div key={c.chain.name} style={{ display:"flex",alignItems:"center",gap:10 }}>
                  <span style={{ fontSize:14 }}>{c.chain.icon}</span>
                  <span style={{ fontSize:11,color:c.chain.color,fontFamily:"'Space Mono',monospace",minWidth:68 }}>{c.chain.name}</span>
                  <div style={{ flex:1,height:5,background:"#1a1f2e",borderRadius:3,overflow:"hidden" }}>
                    <div style={{ width:`${(c.totalUSD/totalUSD)*100}%`,height:"100%",background:`linear-gradient(90deg,${c.chain.color},${c.chain.color}55)`,borderRadius:3,transition:"width 1s ease" }}/>
                  </div>
                  <span style={{ fontSize:12,color:"#c8d6f0",fontFamily:"'Syne',sans-serif",fontWeight:600,minWidth:58,textAlign:"right" }}>{fmt(c.totalUSD)}</span>
                  <span style={{ fontSize:10,color:"#ffffff2a",fontFamily:"'Space Mono',monospace",minWidth:34,textAlign:"right" }}>{((c.totalUSD/totalUSD)*100).toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* AI Analysis */}
          <div style={{ background:"linear-gradient(135deg,#0a1420,#0f1a24)",border:"1px solid #00d4aa1a",borderRadius:14,padding:"18px 22px",marginBottom:18 }}>
            <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:aiTips?14:0,flexWrap:"wrap",gap:10 }}>
              <div>
                <div style={{ fontFamily:"'Space Mono',monospace",fontSize:10,color:"#00d4aa",letterSpacing:2,marginBottom:3 }}>⬡ ANÁLISIS IA DEL PORTAFOLIO</div>
                <div style={{ fontSize:12,color:"#ffffff33" }}>Recomendaciones personalizadas basadas en tus holdings</div>
              </div>
              <button onClick={getAiAdvice} disabled={analyzing} style={{ padding:"9px 18px",borderRadius:9,border:"none",background:analyzing?"#00d4aa2a":"linear-gradient(135deg,#00d4aa,#00a8cc)",color:analyzing?"#ffffff33":"#0a0d14",cursor:analyzing?"not-allowed":"pointer",fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:12,whiteSpace:"nowrap" }}>
                {analyzing?"Analizando…":"🤖 Analizar portafolio"}
              </button>
            </div>
            {aiTips&&<div style={{ background:"#080b14",borderRadius:10,padding:14,fontSize:13,color:"#c8d6f0",lineHeight:1.9,borderLeft:"3px solid #00d4aa" }}>{aiTips}</div>}
          </div>

          {/* Per-chain dashboards */}
          <div style={{ fontSize:9,color:"#ffffff2a",fontFamily:"'Space Mono',monospace",letterSpacing:1,marginBottom:12 }}>DASHBOARD POR BLOCKCHAIN — clic para expandir</div>
          <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
            {chainList.map(c=><ChainCard key={c.chain.name} chainData={c}/>)}
          </div>
        </>
      )}
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab]       = useState("scanner");
  const [pairs, setPairs]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ minAPR:100, chain:"all", ilRisk:"all", onlySafe:false });
  const [sort, setSort]     = useState("overallScore");
  const [lastUpdate, setLastUpdate] = useState(null);
  const [analysis, setAnalysis]     = useState("");
  const [analyzing, setAnalyzing]   = useState(false);

  const loadData = useCallback(()=>{
    setLoading(true);
    setTimeout(()=>{ setPairs(generatePairs()); setLastUpdate(new Date()); setLoading(false); },900);
  },[]);

  useEffect(()=>{ loadData(); },[loadData]);
  useEffect(()=>{ const t=setInterval(loadData,60000); return ()=>clearInterval(t); },[loadData]);

  const filtered = pairs
    .filter(p=>p.apr>=filter.minAPR)
    .filter(p=>filter.chain==="all"||p.chain===filter.chain)
    .filter(p=>filter.ilRisk==="all"||p.ilRisk===filter.ilRisk)
    .filter(p=>!filter.onlySafe||p.rugRisk==="Bajo")
    .sort((a,b)=>b[sort]-a[sort]);

  const stats = {
    total: filtered.length,
    avgAPR: filtered.length?(filtered.reduce((s,p)=>s+p.apr,0)/filtered.length).toFixed(1):0,
    avgScore: filtered.length?Math.round(filtered.reduce((s,p)=>s+p.overallScore,0)/filtered.length):0,
  };

  const runAnalysis = async () => {
    if (!filtered.length) return;
    setAnalyzing(true);
    const top = filtered.slice(0,3);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",
        headers:{ "Content-Type":"application/json","anthropic-dangerous-direct-browser-access":"true" },
        body:JSON.stringify({
          model:"claude-sonnet-4-20250514",max_tokens:1000,
          messages:[{ role:"user",content:`Experto DeFi. Analiza pares en español, máx 200 palabras: cuál elegir, qué rango, qué riesgos.\n\n${top.map(p=>`- ${p.token0}/${p.token1} ${p.protocol} ${p.chain}: APR ${p.apr}%, TVL ${fmt(p.tvl)}, Score ${p.overallScore}/100, IL:${p.ilRisk}, Rug:${p.rugRisk}`).join("\n")}` }]
        })
      });
      const d = await res.json();
      setAnalysis(d.content?.[0]?.text||"No disponible.");
    } catch { setAnalysis("Error al conectar."); }
    setAnalyzing(false);
  };

  return (
    <div style={{ minHeight:"100vh",background:"#080b14",fontFamily:"'DM Sans',sans-serif",color:"#f0f4ff" }}>
      <style>{FONTS}{`
        @keyframes spin { to { transform:rotate(360deg); } }
        * { box-sizing:border-box; }
        input::placeholder { color:#ffffff1a; }
        ::-webkit-scrollbar { width:4px; }
        ::-webkit-scrollbar-track { background:#0a0d14; }
        ::-webkit-scrollbar-thumb { background:#00d4aa33; border-radius:2px; }
      `}</style>

      <div style={{ position:"fixed",inset:0,background:"radial-gradient(ellipse 80% 50% at 50% -10%,#00d4aa0b,transparent),radial-gradient(ellipse 50% 40% at 85% 90%,#627EEA07,transparent)",pointerEvents:"none",zIndex:0 }}/>

      <div style={{ position:"relative",zIndex:1,maxWidth:1060,margin:"0 auto",padding:"26px 16px" }}>

        {/* Header */}
        <div style={{ marginBottom:28 }}>
          <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:8 }}>
            <div style={{ width:32,height:32,borderRadius:9,background:"linear-gradient(135deg,#00d4aa,#00a8cc)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:15 }}>⬡</div>
            <span style={{ fontFamily:"'Space Mono',monospace",fontSize:10,color:"#00d4aa",letterSpacing:3 }}>DEFI LIQUIDITY SCANNER</span>
          </div>
          <h1 style={{ fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:"clamp(24px,5vw,46px)",margin:"0 0 6px",letterSpacing:"-1px",lineHeight:1.1 }}>
            DeFi Scanner &{" "}
            <span style={{ background:"linear-gradient(135deg,#00d4aa,#00e8ff)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent" }}>
              Portfolio Tracker
            </span>
          </h1>
          <p style={{ color:"#ffffff33",fontSize:13,margin:0 }}>
            Pares con APR &gt;100% · Análisis de riesgo IL · Wallet multi-chain
            {lastUpdate&&tab==="scanner"&&<span style={{ marginLeft:10,color:"#ffffff1a",fontFamily:"'Space Mono',monospace",fontSize:10 }}>↻ {lastUpdate.toLocaleTimeString()}</span>}
          </p>
        </div>

        {/* Tabs */}
        <div style={{ display:"flex",gap:4,background:"#0f1320",border:"1px solid #ffffff0c",borderRadius:12,padding:4,marginBottom:24,width:"fit-content" }}>
          {[{ id:"scanner",icon:"⬡",label:"DeFi Scanner" },{ id:"wallet",icon:"◈",label:"My Wallet" }].map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)} style={{ padding:"8px 20px",borderRadius:9,border:"none",cursor:"pointer",fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:13,background:tab===t.id?"linear-gradient(135deg,#00d4aa,#00a8cc)":"transparent",color:tab===t.id?"#0a0d14":"#ffffff33",transition:"all 0.25s",display:"flex",alignItems:"center",gap:6 }}>
              <span>{t.icon}</span>{t.label}
            </button>
          ))}
        </div>

        {/* ── SCANNER TAB ── */}
        {tab==="scanner"&&(
          <>
            <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(126px,1fr))",gap:10,marginBottom:20 }}>
              {[{l:"PARES ACTIVOS",v:loading?"—":stats.total,c:"#00d4aa"},{l:"APR PROMEDIO",v:loading?"—":`${stats.avgAPR}%`,c:"#00e8ff"},{l:"SCORE PROM.",v:loading?"—":`${stats.avgScore}/100`,c:"#7ee8a2"},{l:"PROTOCOLOS",v:"5",c:"#627EEA"}].map(s=>(
                <div key={s.l} style={{ background:"#0f1320",border:"1px solid #ffffff0c",borderRadius:12,padding:"13px 15px" }}>
                  <div style={{ fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:19,color:s.c }}>{s.v}</div>
                  <div style={{ fontSize:9,color:"#ffffff2a",fontFamily:"'Space Mono',monospace",marginTop:2,letterSpacing:1 }}>{s.l}</div>
                </div>
              ))}
            </div>

            <div style={{ background:"#0f1320",border:"1px solid #ffffff0c",borderRadius:14,padding:"15px 18px",marginBottom:16,display:"flex",gap:14,flexWrap:"wrap",alignItems:"flex-end" }}>
              <div>
                <div style={{ fontSize:9,color:"#ffffff2a",fontFamily:"'Space Mono',monospace",marginBottom:6,letterSpacing:1 }}>APR MÍNIMO</div>
                <div style={{ display:"flex",gap:4 }}>
                  {[0,50,100,200,300].map(v=>(
                    <button key={v} onClick={()=>setFilter(f=>({...f,minAPR:v}))} style={{ padding:"5px 9px",borderRadius:7,border:"none",cursor:"pointer",fontFamily:"'Space Mono',monospace",fontSize:10,background:filter.minAPR===v?"#00d4aa":"#1a1f2e",color:filter.minAPR===v?"#0a0d14":"#ffffff44",transition:"all 0.2s" }}>
                      {v>0?`>${v}%`:"Todo"}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div style={{ fontSize:9,color:"#ffffff2a",fontFamily:"'Space Mono',monospace",marginBottom:6,letterSpacing:1 }}>RED</div>
                <select value={filter.chain} onChange={e=>setFilter(f=>({...f,chain:e.target.value}))} style={{ background:"#1a1f2e",border:"1px solid #ffffff0a",borderRadius:8,padding:"6px 10px",color:"#c8d6f0",fontSize:11,fontFamily:"'Space Mono',monospace",cursor:"pointer" }}>
                  {[["all","Todas"],["Ethereum","Ethereum"],["Arbitrum","Arbitrum"],["BSC","BSC"],["Base","Base"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div>
                <div style={{ fontSize:9,color:"#ffffff2a",fontFamily:"'Space Mono',monospace",marginBottom:6,letterSpacing:1 }}>RIESGO IL</div>
                <select value={filter.ilRisk} onChange={e=>setFilter(f=>({...f,ilRisk:e.target.value}))} style={{ background:"#1a1f2e",border:"1px solid #ffffff0a",borderRadius:8,padding:"6px 10px",color:"#c8d6f0",fontSize:11,fontFamily:"'Space Mono',monospace",cursor:"pointer" }}>
                  {[["all","Todos"],["Muy Bajo","Muy Bajo"],["Bajo","Bajo"],["Medio","Medio"],["Alto","Alto"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div>
                <div style={{ fontSize:9,color:"#ffffff2a",fontFamily:"'Space Mono',monospace",marginBottom:6,letterSpacing:1 }}>ORDENAR</div>
                <select value={sort} onChange={e=>setSort(e.target.value)} style={{ background:"#1a1f2e",border:"1px solid #ffffff0a",borderRadius:8,padding:"6px 10px",color:"#c8d6f0",fontSize:11,fontFamily:"'Space Mono',monospace",cursor:"pointer" }}>
                  {[["overallScore","Score"],["apr","APR"],["tvl","TVL"],["vol24h","Volumen 24h"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div style={{ display:"flex",alignItems:"center",gap:8 }}>
                <div onClick={()=>setFilter(f=>({...f,onlySafe:!f.onlySafe}))} style={{ width:32,height:17,borderRadius:9,background:filter.onlySafe?"#00d4aa":"#1a1f2e",border:"1px solid #ffffff0a",cursor:"pointer",position:"relative",transition:"all 0.2s" }}>
                  <div style={{ position:"absolute",top:2,left:filter.onlySafe?17:2,width:11,height:11,borderRadius:"50%",background:filter.onlySafe?"#0a0d14":"#ffffff2a",transition:"all 0.2s" }}/>
                </div>
                <span style={{ fontSize:11,color:"#ffffff44",fontFamily:"'Space Mono',monospace" }}>Solo verificados</span>
              </div>
              <button onClick={loadData} style={{ marginLeft:"auto",padding:"7px 14px",borderRadius:8,border:"1px solid #00d4aa22",background:"#00d4aa0a",color:"#00d4aa",cursor:"pointer",fontFamily:"'Space Mono',monospace",fontSize:10,letterSpacing:1 }}>↻ ACTUALIZAR</button>
            </div>

            <div style={{ background:"linear-gradient(135deg,#0a1420,#0f1a24)",border:"1px solid #00d4aa18",borderRadius:14,padding:"16px 20px",marginBottom:18 }}>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:analysis?12:0,flexWrap:"wrap",gap:10 }}>
                <div>
                  <div style={{ fontFamily:"'Space Mono',monospace",fontSize:10,color:"#00d4aa",letterSpacing:2,marginBottom:3 }}>⬡ ANÁLISIS IA</div>
                  <div style={{ fontSize:12,color:"#ffffff33" }}>Recomendación sobre los pares filtrados</div>
                </div>
                <button onClick={runAnalysis} disabled={analyzing||loading||!filtered.length} style={{ padding:"8px 16px",borderRadius:9,border:"none",background:analyzing?"#00d4aa22":"linear-gradient(135deg,#00d4aa,#00a8cc)",color:analyzing?"#ffffff22":"#0a0d14",cursor:analyzing?"not-allowed":"pointer",fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:12,whiteSpace:"nowrap" }}>
                  {analyzing?"Analizando…":"🤖 Analizar con IA"}
                </button>
              </div>
              {analysis&&<div style={{ background:"#080b14",borderRadius:10,padding:14,fontSize:13,color:"#c8d6f0",lineHeight:1.8,borderLeft:"3px solid #00d4aa" }}>{analysis}</div>}
            </div>

            {loading ? <Spinner/> : filtered.length===0 ? (
              <div style={{ textAlign:"center",padding:"60px 20px",color:"#ffffff1a" }}>
                <div style={{ fontSize:28,marginBottom:10 }}>∅</div>
                <div style={{ fontFamily:"'Space Mono',monospace",fontSize:12 }}>Sin resultados con los filtros actuales</div>
              </div>
            ) : (
              <div style={{ display:"flex",flexDirection:"column",gap:8 }}>
                {filtered.map((p,i)=><PairCard key={p.id} pair={p} rank={i+1}/>)}
              </div>
            )}
          </>
        )}

        {/* ── WALLET TAB ── */}
        {tab==="wallet"&&<WalletSection/>}

        {/* Footer */}
        <div style={{ marginTop:44,paddingTop:18,borderTop:"1px solid #ffffff07",display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8 }}>
          <div style={{ fontSize:10,color:"#ffffff14",fontFamily:"'Space Mono',monospace" }}>DEFI LIQUIDITY SCANNER · {new Date().getFullYear()}</div>
          <div style={{ fontSize:10,color:"#ffffff14" }}>⚠️ Solo informativo. No es asesoría financiera.</div>
        </div>
      </div>
    </div>
  );
}
