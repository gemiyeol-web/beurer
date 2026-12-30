// Supply and purchase share the five-column price request. Values are VAT-exclusive.
function priceRequestName(label,date=todayStr()){
  return date.slice(2).replaceAll('-','')+'_'+label+'_공급가조정요청.xlsx';
}

function supplyRequestLabel(list){
  const bases=new Set(list.map(p=>getPoProductPurchaseInfo(p).basis));
  if(bases.size>1)return '혼합';
  const basis=bases.size ? [...bases][0] : poGlobalCostBasis;
  return basis==='CUSTOM'?'직접입력':getBuyPoChannelConfig(basis).shortLabel;
}

async function savePriceRequest(items,label,date=todayStr()){
  if(!items.length){
    showToast('발주서에 담긴 품목이 없습니다.','warning');
    return 'cancelled';
  }
  const missing=items.filter(item=>!(item.price>0 && item.product.purchasePrice>0));
  if(missing.length && !window.confirm(missing.length+'개 품목의 원공급가 또는 변경 요청 공급가가 0원입니다. 그대로 저장할까요?'))return 'cancelled';
  const {rows,addRow}=createExcelRows('ABCDE');
  addRow(['보이러 '+label+' 공급가 조정 요청 — 출고일 '+date],[1],' ht="17.25" customHeight="1"');
  addRow([],[]);
  addRow(['품목코드','품명','원공급가\n(VAT별도)','변경 요청 공급가\n(VAT별도)','수량'],[2,2,2,2,2],' ht="31.5" customHeight="1"');
  let total=0;
  for(const {product:p,price,qty} of items){
    addRow([String(p.itemCode||''),String(p.name||''),Number(p.purchasePrice)||0,price,qty],[7,7,8,8,8]);
    total+=qty;
  }
  const footer=[11,11,11,11,11];
  addRow(['합계',null,null,null,{formula:'SUM(E4:E'+rows.length+')',value:total}],footer);
  for(let i=0;i<3;i++)addRow([null,null,null,null,null],footer);
  const bytes=writeExcelTemplate(priceRequestForm,rows,'공급가 조정요청');
  const fileName=priceRequestName(label,date);
  return saveExcelBytes(bytes,fileName,'공급가 조정 요청서 저장 완료');
}

async function exportSupplyPriceRequest(){
  const list=supplyCartItems();
  const items=list.map(product=>({
    product,qty:Number(poCart[product.id]),price:getPoProductPurchaseInfo(product).exVat
  }));
  try{
    await savePriceRequest(items,supplyRequestLabel(list));
  }catch(error){
    console.error(error);
    showToast('공급가 조정 요청서를 저장하지 못했습니다.','error');
  }
}

// Only the source layout and formatting are retained.
const priceRequestForm = {
  "sheet": "<worksheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><sheetPr><outlinePr summaryBelow=\"1\" summaryRight=\"1\"/><pageSetUpPr/></sheetPr><dimension ref=\"A1:E{last}\"/><sheetViews><sheetView tabSelected=\"1\" workbookViewId=\"0\"><selection activeCell=\"A1\" sqref=\"A1\"/></sheetView></sheetViews><sheetFormatPr baseColWidth=\"8\" defaultRowHeight=\"16.5\"/><cols><col width=\"16\" customWidth=\"1\" min=\"1\" max=\"1\"/><col width=\"26\" customWidth=\"1\" min=\"2\" max=\"2\"/><col width=\"12\" customWidth=\"1\" min=\"3\" max=\"3\"/><col width=\"18\" customWidth=\"1\" min=\"4\" max=\"4\"/><col width=\"8\" customWidth=\"1\" min=\"5\" max=\"5\"/></cols><sheetData>{rows}</sheetData><pageMargins left=\"0.75\" right=\"0.75\" top=\"1\" bottom=\"1\" header=\"0.5\" footer=\"0.5\"/></worksheet>",
  "styles": "<styleSheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><numFmts count=\"0\"/><fonts count=\"6\"><font><name val=\"맑은 고딕\"/><family val=\"2\"/><color theme=\"1\"/><sz val=\"11\"/><scheme val=\"minor\"/></font><font><name val=\"Arial\"/><family val=\"2\"/><b val=\"1\"/><sz val=\"13\"/></font><font><name val=\"Arial\"/><family val=\"2\"/><b val=\"1\"/><sz val=\"11\"/></font><font><name val=\"Arial\"/><family val=\"2\"/><sz val=\"11\"/></font><font><name val=\"맑은 고딕\"/><charset val=\"129\"/><family val=\"3\"/><sz val=\"8\"/><scheme val=\"minor\"/></font><font><name val=\"Calibri\"/><family val=\"2\"/><color theme=\"1\"/><sz val=\"12\"/><scheme val=\"minor\"/></font></fonts><fills count=\"3\"><fill><patternFill/></fill><fill><patternFill patternType=\"gray125\"/></fill><fill><patternFill patternType=\"solid\"><fgColor rgb=\"FFE7E6E6\"/></patternFill></fill></fills><borders count=\"2\"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style=\"thin\"><color auto=\"1\"/></left><right style=\"thin\"><color auto=\"1\"/></right><top style=\"thin\"><color auto=\"1\"/></top><bottom style=\"thin\"><color auto=\"1\"/></bottom><diagonal/></border></borders><cellStyleXfs count=\"2\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\"/><xf numFmtId=\"0\" fontId=\"5\" fillId=\"0\" borderId=\"0\"/></cellStyleXfs><cellXfs count=\"16\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\" pivotButton=\"0\" quotePrefix=\"0\" xfId=\"0\"/><xf numFmtId=\"0\" fontId=\"1\" fillId=\"0\" borderId=\"0\" pivotButton=\"0\" quotePrefix=\"0\" xfId=\"0\"/><xf numFmtId=\"0\" fontId=\"2\" fillId=\"2\" borderId=\"1\" applyAlignment=\"1\" pivotButton=\"0\" quotePrefix=\"0\" xfId=\"0\"><alignment horizontal=\"center\" vertical=\"center\" wrapText=\"1\"/></xf><xf numFmtId=\"0\" fontId=\"3\" fillId=\"0\" borderId=\"1\" pivotButton=\"0\" quotePrefix=\"0\" xfId=\"0\"/><xf numFmtId=\"3\" fontId=\"3\" fillId=\"0\" borderId=\"1\" pivotButton=\"0\" quotePrefix=\"0\" xfId=\"0\"/><xf numFmtId=\"0\" fontId=\"2\" fillId=\"0\" borderId=\"1\" pivotButton=\"0\" quotePrefix=\"0\" xfId=\"0\"/><xf numFmtId=\"3\" fontId=\"2\" fillId=\"0\" borderId=\"1\" pivotButton=\"0\" quotePrefix=\"0\" xfId=\"0\"/><xf numFmtId=\"0\" fontId=\"3\" fillId=\"0\" borderId=\"1\" pivotButton=\"0\" quotePrefix=\"0\" xfId=\"1\"/><xf numFmtId=\"3\" fontId=\"3\" fillId=\"0\" borderId=\"1\" pivotButton=\"0\" quotePrefix=\"0\" xfId=\"1\"/><xf numFmtId=\"0\" fontId=\"2\" fillId=\"0\" borderId=\"1\" pivotButton=\"0\" quotePrefix=\"0\" xfId=\"1\"/><xf numFmtId=\"3\" fontId=\"2\" fillId=\"0\" borderId=\"1\" pivotButton=\"0\" quotePrefix=\"0\" xfId=\"1\"/><xf numFmtId=\"0\" fontId=\"5\" fillId=\"0\" borderId=\"0\" pivotButton=\"0\" quotePrefix=\"0\" xfId=\"1\"/><xf numFmtId=\"0\" fontId=\"3\" fillId=\"0\" borderId=\"0\" pivotButton=\"0\" quotePrefix=\"0\" xfId=\"1\"/><xf numFmtId=\"3\" fontId=\"3\" fillId=\"0\" borderId=\"0\" pivotButton=\"0\" quotePrefix=\"0\" xfId=\"1\"/><xf numFmtId=\"0\" fontId=\"2\" fillId=\"0\" borderId=\"0\" pivotButton=\"0\" quotePrefix=\"0\" xfId=\"1\"/><xf numFmtId=\"3\" fontId=\"2\" fillId=\"0\" borderId=\"0\" pivotButton=\"0\" quotePrefix=\"0\" xfId=\"1\"/></cellXfs><cellStyles count=\"2\"><cellStyle name=\"표준\" xfId=\"0\" builtinId=\"0\"/><cellStyle name=\"Normal\" xfId=\"1\" builtinId=\"0\" hidden=\"0\"/></cellStyles><tableStyles count=\"0\" defaultTableStyle=\"TableStyleMedium9\" defaultPivotStyle=\"PivotStyleLight16\"/><colors><indexedColors><rgbColor rgb=\"00000000\"/><rgbColor rgb=\"00FFFFFF\"/><rgbColor rgb=\"00FF0000\"/><rgbColor rgb=\"0000FF00\"/><rgbColor rgb=\"000000FF\"/><rgbColor rgb=\"00FFFF00\"/><rgbColor rgb=\"00FF00FF\"/><rgbColor rgb=\"0000FFFF\"/><rgbColor rgb=\"00000000\"/><rgbColor rgb=\"00FFFFFF\"/><rgbColor rgb=\"00FF0000\"/><rgbColor rgb=\"0000FF00\"/><rgbColor rgb=\"000000FF\"/><rgbColor rgb=\"00FFFF00\"/><rgbColor rgb=\"00FF00FF\"/><rgbColor rgb=\"0000FFFF\"/><rgbColor rgb=\"00800000\"/><rgbColor rgb=\"00008000\"/><rgbColor rgb=\"00000080\"/><rgbColor rgb=\"00808000\"/><rgbColor rgb=\"00800080\"/><rgbColor rgb=\"00008080\"/><rgbColor rgb=\"00C0C0C0\"/><rgbColor rgb=\"00808080\"/><rgbColor rgb=\"009999FF\"/><rgbColor rgb=\"00993366\"/><rgbColor rgb=\"00FFFFCC\"/><rgbColor rgb=\"00CCFFFF\"/><rgbColor rgb=\"00660066\"/><rgbColor rgb=\"00FF8080\"/><rgbColor rgb=\"000066CC\"/><rgbColor rgb=\"00CCCCFF\"/><rgbColor rgb=\"00000080\"/><rgbColor rgb=\"00FF00FF\"/><rgbColor rgb=\"00FFFF00\"/><rgbColor rgb=\"0000FFFF\"/><rgbColor rgb=\"00800080\"/><rgbColor rgb=\"00800000\"/><rgbColor rgb=\"00008080\"/><rgbColor rgb=\"000000FF\"/><rgbColor rgb=\"0000CCFF\"/><rgbColor rgb=\"00CCFFFF\"/><rgbColor rgb=\"00CCFFCC\"/><rgbColor rgb=\"00FFFF99\"/><rgbColor rgb=\"0099CCFF\"/><rgbColor rgb=\"00FF99CC\"/><rgbColor rgb=\"00CC99FF\"/><rgbColor rgb=\"00FFCC99\"/><rgbColor rgb=\"003366FF\"/><rgbColor rgb=\"0033CCCC\"/><rgbColor rgb=\"0099CC00\"/><rgbColor rgb=\"00FFCC00\"/><rgbColor rgb=\"00FF9900\"/><rgbColor rgb=\"00FF6600\"/><rgbColor rgb=\"00666699\"/><rgbColor rgb=\"00969696\"/><rgbColor rgb=\"00003366\"/><rgbColor rgb=\"00339966\"/><rgbColor rgb=\"00003300\"/><rgbColor rgb=\"00333300\"/><rgbColor rgb=\"00993300\"/><rgbColor rgb=\"00993366\"/><rgbColor rgb=\"00333399\"/><rgbColor rgb=\"00333333\"/></indexedColors></colors></styleSheet>"
};
