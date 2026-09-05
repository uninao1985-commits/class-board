/* Images are read from the user's native paste event, never in the background. */
(function(root){
  function imageFrom(data){
    for(const item of Array.from(data?.items||[])){if(item.kind==='file'&&item.type.startsWith('image/')){const file=item.getAsFile();if(file)return file;}}
    return Array.from(data?.files||[]).find(file=>file.type.startsWith('image/'))||null;
  }
  const api={imageFrom};root.ClassBoardClipboard=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
