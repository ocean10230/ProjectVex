declare type NativeFSOpcode = "write"|"close"|"unlink"|"size"|"stat"|"getFile"|"writeFile"|"rename"|"list"|"writeChunk"|"closeFile"
declare type NativeFSData = BufferSource | Blob | string | null
declare type NativeFSOpHandlerData =  {
    name: string,
    offset: number,

    data: BufferSource | Blob | string | null,
    op: NativeFSOpcode,

    truncate: boolean,

    oldName: string,
    newName: string
}