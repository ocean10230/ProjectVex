type Alias =
  | 'best'
  | 'worst'
  | 'bestvideo'
  | 'worstvideo'
  | 'bestaudio'
  | 'worstaudio'
  | 'all'
  | 'mergeall'

type Target = Alias | `${number}`;
type FilterOp = '=' | '!=' | '<' | '<=' | '>' | '>=' | '^=' | '$=' | '*=' | '~=';
type FilterField =
  | 'ext'
  | 'acodec'
  | 'vcodec'
  | 'height'
  | 'width'
  | 'fps'
  | 'tbr'
  | 'abr'
  | 'vbr'
  | 'filesize'
  | 'language'
  | 'dynamic_range';
type Filter = `[${FilterField}${FilterOp}${'?' | ''}${string | number}]`
type SingleSelector =
  | Target
  | `${Target}${Filter}`
  | `${Target}${Filter}${Filter}`
type MergedSelector =
  | SingleSelector
  | `${SingleSelector}+${SingleSelector}`
declare type YoutubeFormatString =
  | MergedSelector
  | `${MergedSelector}/${MergedSelector}`
  | `${MergedSelector}/${MergedSelector}/${MergedSelector}`
  | (string & {})
