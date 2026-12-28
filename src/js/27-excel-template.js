function createExcelRows(columns) {
  const rows = [];
  function addRow(values, styles, height = '') {
    const row = rows.length + 1;
    const cells = values.map((value,index) => {
      const address = columns[index] + row;
      const cell = '<c r="' + address + '" s="' + styles[index] + '"';
      if (value === null) return cell + '/>';
      if (typeof value === 'object' && value.formula) {
        return cell + '><f>' + value.formula + '</f><v>' + value.value + '</v></c>';
      }
      if (typeof value === 'number') return cell + '><v>' + value + '</v></c>';
      const plain = String(value).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'')
        .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
      return cell + ' t="inlineStr"><is><t xml:space="preserve">' + plain + '</t></is></c>';
    });
    rows.push('<row r="' + row + '"' + height + '>' + cells.join('') + '</row>');
  }
  return {rows,addRow};
}

function writeExcelTemplate(template,rows,sheetName) {
  // SheetJS supplies the package and relationships. Preserve Excel's original cell formats.
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet([[1]]),sheetName);
  const bytes = XLSX.write(book,{bookType:'xlsx',type:'array'});
  const zip = XLSX.CFB.read(new Uint8Array(bytes),{type:'buffer'});
  const sheet = template.sheet.replaceAll('{last}',rows.length).replace('{rows}',()=>rows.join(''));
  const encoder = new TextEncoder();
  for (const [path,xml] of [['xl/styles.xml',template.styles],['xl/worksheets/sheet1.xml',sheet]]) {
    const entry = XLSX.CFB.find(zip,'/'+path);
    if (!entry) throw Error('Missing '+path);
    entry.content = encoder.encode(xml);
    entry.size = entry.content.length;
  }
  return XLSX.CFB.write(zip,{fileType:'zip',type:'buffer',compression:false});
}

