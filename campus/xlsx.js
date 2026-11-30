"use strict";
/* Generador de libros .xlsx sin dependencias (celdas, fórmulas, formatos y gráficos de columnas/barras).
   Campus Virtual H3L · autor: Leandro Collell */
const XLSXW=(()=>{
  const X=s=>String(s??"").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
  const col=i=>{let s="";for(i++;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s};
  const ref=(c,r)=>col(c)+(r+1);
  const HEAD='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const NS='xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const REL="http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
  const rels=l=>HEAD+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+l.map(([id,t,g])=>`<Relationship Id="${id}" Type="${t.startsWith("http")?t:REL+t}" Target="${g}"/>`).join("")+"</Relationships>";

  /* estilos: 0 normal · 1 encabezado · 2 título · 3 fecha · 4 hora · 5 entero · 6 un decimal · 7 porcentaje · 8 nota · 9 fecha y hora · 10 negrita · 11 texto con ajuste */
  const ST={head:1,title:2,date:3,time:4,int:5,dec:6,pct:7,note:8,datetime:9,bold:10,wrap:11};
  const styles=()=>{
    const xf=(num,font,fill,border,al)=>`<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0"${num?' applyNumberFormat="1"':""}${font?' applyFont="1"':""}${fill?' applyFill="1"':""}${al?` applyAlignment="1">${al}</xf>`:"/>"}`;
    const dxf=(f,b)=>`<dxf><font><color rgb="FF${f}"/></font><fill><patternFill><bgColor rgb="FF${b}"/></patternFill></fill></dxf>`;
    return HEAD+`<styleSheet ${NS}><numFmts count="5"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="hh:mm"/><numFmt numFmtId="166" formatCode="#,##0.0"/><numFmt numFmtId="167" formatCode="0%"/><numFmt numFmtId="168" formatCode="dd/mm/yyyy hh:mm"/></numFmts>
<fonts count="5"><font><sz val="10"/><color rgb="FF1B2943"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="15"/><color rgb="FF1B2943"/><name val="Georgia"/><family val="1"/></font><font><i/><sz val="9"/><color rgb="FF5B6B88"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="10"/><color rgb="FF1B2943"/><name val="Calibri"/><family val="2"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1B2943"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="12">${xf(0,0,0,0)}${xf(0,1,2,0,'<alignment vertical="center" wrapText="1"/>')}${xf(0,2,0,0)}${xf(164,0,0,0)}${xf(165,0,0,0)}${xf(1,0,0,0)}${xf(166,0,0,0)}${xf(167,0,0,0)}${xf(0,3,0,0)}${xf(168,0,0,0)}${xf(0,4,0,0)}${xf(0,0,0,0,'<alignment vertical="top" wrapText="1"/>')}</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
<dxfs count="3">${dxf("B23A2E","FBE6E3")}${dxf("8A5600","FDF0D5")}${dxf("177658","E1F3EA")}</dxfs></styleSheet>`;
  };

  function cellXml(cell,c,r){
    if(cell==null||cell==="")return"";
    const o=typeof cell==="object"?cell:{v:cell},s=o.s?` s="${o.s}"`:"",a=`r="${ref(c,r)}"${s}`;
    if(o.f!=null){
      if(typeof o.v==="string")return `<c ${a} t="str"><f>${X(o.f)}</f><v>${X(o.v)}</v></c>`;
      return `<c ${a}><f>${X(o.f)}</f>${o.v==null?"":`<v>${o.v}</v>`}</c>`;
    }
    if(typeof o.v==="number")return isFinite(o.v)?`<c ${a}><v>${o.v}</v></c>`:"";
    if(o.v==null||o.v==="")return o.s?`<c ${a}/>`:"";
    return `<c ${a} t="inlineStr"><is><t xml:space="preserve">${X(String(o.v).slice(0,32000))}</t></is></c>`;
  }
  function sheetXml(sh,hasDraw){
    const rows=sh.rows.map((row,r)=>{const h=(sh.heights||{})[r];return `<row r="${r+1}"${h?` ht="${h}" customHeight="1"`:""}>${(row||[]).map((cell,c)=>cellXml(cell,c,r)).join("")}</row>`}).join("");
    const pane=sh.freeze?`<pane ySplit="${sh.freeze}" topLeftCell="A${sh.freeze+1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${sh.freeze+1}" sqref="A${sh.freeze+1}"/>`:"";
    let cf=sh.bars?`<conditionalFormatting sqref="${sh.bars}"><cfRule type="dataBar" priority="10"><dataBar><cfvo type="num" val="0"/><cfvo type="num" val="1"/><color rgb="FF9DB7EC"/></dataBar></cfRule></conditionalFormatting>`:"";
    if(sh.states){const{range,first,list}=sh.states;cf+=`<conditionalFormatting sqref="${range}">${list.map(([txt,dxf],i)=>`<cfRule type="containsText" dxfId="${dxf}" priority="${i+1}" operator="containsText" text="${X(txt)}"><formula>NOT(ISERROR(SEARCH("${X(txt)}",${first})))</formula></cfRule>`).join("")}</conditionalFormatting>`}
    return HEAD+`<worksheet ${NS}><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0">${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="13.8"/>${sh.cols?`<cols>${sh.cols.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join("")}</cols>`:""}<sheetData>${rows}</sheetData>${sh.filter?`<autoFilter ref="${sh.filter}"/>`:""}${cf}<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>${hasDraw?'<drawing r:id="rId1"/>':""}</worksheet>`;
  }
  const rich=(t,sz)=>`<c:tx><c:rich><a:bodyPr/><a:p><a:pPr><a:defRPr sz="${sz}" b="1"/></a:pPr><a:r><a:rPr lang="es-AR" sz="${sz}" b="1"/><a:t>${X(t)}</a:t></a:r></a:p></c:rich></c:tx>`;
  function chartXml(ch){
    const n=ch.cats.length,bar=!!ch.horizontal;
    const txt='<c:txPr><a:bodyPr/><a:p><a:pPr><a:defRPr sz="800"><a:solidFill><a:srgbClr val="5B6B88"/></a:solidFill></a:defRPr></a:pPr><a:endParaRPr lang="es-AR"/></a:p></c:txPr>';
    const line=c=>`<c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="${c}"/></a:solidFill></a:ln></c:spPr>`;
    return HEAD+`<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${REL.slice(0,-1)}"><c:roundedCorners val="0"/><c:chart><c:title>${rich(ch.title,1100)}<c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>
<c:barChart><c:barDir val="${bar?"bar":"col"}"/><c:grouping val="clustered"/><c:varyColors val="0"/><c:ser><c:idx val="0"/><c:order val="0"/><c:tx><c:v>${X(ch.series)}</c:v></c:tx><c:spPr><a:solidFill><a:srgbClr val="3A6BD0"/></a:solidFill></c:spPr><c:invertIfNegative val="0"/>
${ch.labels?`<c:dLbls>${ch.pct?'<c:numFmt formatCode="0%" sourceLinked="0"/>':""}${txt}<c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls>`:""}
<c:cat><c:strRef><c:f>${X(ch.catRef)}</c:f><c:strCache><c:ptCount val="${n}"/>${ch.cats.map((v,i)=>`<c:pt idx="${i}"><c:v>${X(v)}</c:v></c:pt>`).join("")}</c:strCache></c:strRef></c:cat>
<c:val><c:numRef><c:f>${X(ch.valRef)}</c:f><c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="${n}"/>${ch.vals.map((v,i)=>`<c:pt idx="${i}"><c:v>${v}</c:v></c:pt>`).join("")}</c:numCache></c:numRef></c:val></c:ser><c:gapWidth val="40"/><c:axId val="111"/><c:axId val="222"/></c:barChart>
<c:catAx><c:axId val="111"/><c:scaling><c:orientation val="${bar?"maxMin":"minMax"}"/></c:scaling><c:delete val="0"/><c:axPos val="${bar?"l":"b"}"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>${line("C3CDDD")}${txt}<c:crossAx val="222"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>
<c:valAx><c:axId val="222"/><c:scaling><c:orientation val="minMax"/>${ch.pct?'<c:max val="1"/>':""}<c:min val="0"/></c:scaling><c:delete val="0"/><c:axPos val="${bar?"t":"l"}"/><c:majorGridlines>${line("E3E8F0")}</c:majorGridlines><c:numFmt formatCode="${ch.pct?"0%":"#,##0"}" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln><a:noFill/></a:ln></c:spPr>${txt}<c:crossAx val="111"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx></c:plotArea><c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>`;
  }
  const drawingXml=list=>HEAD+`<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">${list.map((ch,i)=>{const[c,r,w,h]=ch.at;const p=(t,c,r)=>`<xdr:${t}><xdr:col>${c}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${r}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:${t}>`;
    return `<xdr:twoCellAnchor editAs="oneCell">${p("from",c,r)}${p("to",c+w,r+h)}<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${i+2}" name="Grafico ${i+1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="${REL.slice(0,-1)}" r:id="rId${i+1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`}).join("")}</xdr:wsDr>`;

  /* ZIP sin compresión */
  const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
  const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
  function zip(files){
    const enc=new TextEncoder(),d=new Date(),time=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1),date=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate();
    const parts=[],cen=[];let off=0;
    const rec=a=>{const n=a.reduce((s,[,l])=>s+l,0),u=new Uint8Array(n),v=new DataView(u.buffer);let p=0;a.forEach(([x,l])=>{l===4?v.setUint32(p,x,true):v.setUint16(p,x,true);p+=l});return u};
    files.forEach(([name,text])=>{const nm=enc.encode(name),data=enc.encode(text),crc=crc32(data);
      const common=[[20,2],[0x0800,2],[0,2],[time,2],[date,2],[crc,4],[data.length,4],[data.length,4],[nm.length,2],[0,2]];
      parts.push(rec([[0x04034b50,4],...common]),nm,data);
      cen.push(rec([[0x02014b50,4],[20,2],...common,[0,2],[0,2],[0,2],[0,4],[off,4]]),nm);
      off+=30+nm.length+data.length});
    const csize=cen.reduce((s,a)=>s+a.length,0);
    const all=[...parts,...cen,rec([[0x06054b50,4],[0,2],[0,2],[files.length,2],[files.length,2],[csize,4],[off,4],[0,2]])];
    const out=new Uint8Array(all.reduce((s,a)=>s+a.length,0));let p=0;all.forEach(a=>{out.set(a,p);p+=a.length});return out;
  }

  function build({sheets,author,title}){
    const files=[],types=[];let nd=0,nc=0;
    const ov=(p,t)=>types.push(`<Override PartName="/${p}" ContentType="application/vnd.openxmlformats-${t}+xml"/>`);
    const add=(p,x,t)=>{files.push([p,x]);if(t)ov(p,t)};
    sheets.forEach((sh,i)=>{
      const ch=sh.charts||[];
      add(`xl/worksheets/sheet${i+1}.xml`,sheetXml(sh,ch.length>0),"officedocument.spreadsheetml.worksheet");
      if(!ch.length)return;
      nd++;add(`xl/worksheets/_rels/sheet${i+1}.xml.rels`,rels([["rId1","drawing",`../drawings/drawing${nd}.xml`]]));
      add(`xl/drawings/drawing${nd}.xml`,drawingXml(ch),"officedocument.drawing");
      const dr=ch.map((c,k)=>{nc++;add(`xl/charts/chart${nc}.xml`,chartXml(c),"officedocument.drawingml.chart");return[`rId${k+1}`,"chart",`../charts/chart${nc}.xml`]});
      add(`xl/drawings/_rels/drawing${nd}.xml.rels`,rels(dr));
    });
    const names=sheets.map((s,i)=>s.filter?`<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${X(s.name)}'!${s.filter.replace(/([A-Z]+)(\d+)/g,"$$$1$$$2")}</definedName>`:"").join("");
    add("xl/workbook.xml",HEAD+`<workbook ${NS}><bookViews><workbookView/></bookViews><sheets>${sheets.map((s,i)=>`<sheet name="${X(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join("")}</sheets>${names?`<definedNames>${names}</definedNames>`:""}<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`,"officedocument.spreadsheetml.sheet.main");
    add("xl/_rels/workbook.xml.rels",rels([...sheets.map((s,i)=>[`rId${i+1}`,"worksheet",`worksheets/sheet${i+1}.xml`]),[`rId${sheets.length+1}`,"styles","styles.xml"]]));
    add("xl/styles.xml",styles(),"officedocument.spreadsheetml.styles");
    const iso=new Date().toISOString().replace(/\.\d+Z$/,"Z");
    add("docProps/core.xml",HEAD+`<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${X(title)}</dc:title><dc:creator>${X(author)}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${iso}</dcterms:created></cp:coreProperties>`,"package.core-properties");
    files.unshift(["[Content_Types].xml",HEAD+`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${types.join("")}</Types>`],
      ["_rels/.rels",rels([["rId1","officeDocument","xl/workbook.xml"],["rId2","http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties","docProps/core.xml"]])]);
    return zip(files);
  }
  return{build,ST,col};
})();
