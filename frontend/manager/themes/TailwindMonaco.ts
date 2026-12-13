import * as monaco from "monaco-editor/editor/editor.api"

let registered = false

export const registerSyntaxHighlighting = () => {
    if (registered) return
    registered = true

    monaco.languages.register({ id: "tailwindcss" })

    monaco.languages.setLanguageConfiguration("tailwindcss", {
        wordPattern: /(#?-?\d*\.\d\w*%?)|((::|[@#.!:])?[\w-?]+%?)|::|[@#.!:]/g,
        comments: { blockComment: ["/*", "*/"], },
        brackets: [
            ["{", "}"],
            ["[", "]"],
            ["(", ")"],
        ],
        autoClosingPairs: [
            { open: "{", close: "}", notIn: ["string", "comment"] },
            { open: "[", close: "]", notIn: ["string", "comment"] },
            { open: "(", close: ")", notIn: ["string", "comment"] },
            { open: '"', close: '"', notIn: ["string", "comment"] },
            { open: "'", close: "'", notIn: ["string", "comment"] },
        ],
        surroundingPairs: [
            { open: "{", close: "}" },
            { open: "[", close: "]" },
            { open: "(", close: ")" },
            { open: '"', close: '"' },
            { open: "'", close: "'" },
        ],
    })

    monaco.languages.setMonarchTokensProvider("tailwindcss", {
        defaultToken: "",
        tokenPostfix: ".css",
        ws: "[ \t\n\r\f]*",
        identifier: "-?-?([a-zA-Z_]|\\\\[0-9a-fA-F]{1,6}\\s?)[\\w\\-]*",
        brackets: [
            { open: "{", close: "}", token: "delimiter.bracket" },
            { open: "[", close: "]", token: "delimiter.bracket" },
            { open: "(", close: ")", token: "delimiter.parenthesis" },
        ],
        tokenizer: {
            root: [{ include: "@selector" }],
            selector: [
                { include: "@comments" },
                { include: "@import" },
                { include: "@strings" },
                [
                    /[@](theme|utility|custom-variant|variant|layer|keyframes|-webkit-keyframes|-moz-keyframes|-o-keyframes|media|supports|container|scope|starting-style|page|font-face)\b/,
                    "keyword",
                ],
                [/[@](apply)\b/, { token: "keyword", next: "@tailwindApply" }],
                [/[@](source|reference|plugin|config|charset|namespace)\b/, { token: "keyword", next: "@declarationbody" }],
                [/(url-prefix|url)(\()/, ["attribute.value", { token: "delimiter.parenthesis", next: "@urldeclaration" }]],
                { include: "@selectorname" },
                [/[*]/, "tag"],
                [/[>+~,&]/, "delimiter"],
                [/\[/, { token: "delimiter.bracket", next: "@selectorattribute" }],
                [/\{/, { token: "delimiter.bracket", next: "@selectorbody" }],
            ],
            selectorbody: [
                { include: "@comments" },
                [/[@](apply)\b/, { token: "keyword", next: "@tailwindApply" }],
                [/[@](media|supports|container|layer|variant|starting-style)\b/, "keyword"],
                [/[*_]?@identifier@ws:(?=(\s|\d|[^{;}]*[;}]))/, "attribute.name", "@rulevalue"],
                { include: "@selectorname" },
                [/[>+~,&*]/, "delimiter"],
                [/\[/, { token: "delimiter.bracket", next: "@selectorattribute" }],
                [/\{/, { token: "delimiter.bracket", next: "@selectorbody" }],
                [/\}/, { token: "delimiter.bracket", next: "@pop" }],
            ],
            tailwindApply: [
                { include: "@comments" },
                [/;/, { token: "delimiter", next: "@pop" }],
                [/\}/, { token: "@rematch", next: "@pop" }],
                [/[a-zA-Z0-9_-]+:/, "type.identifier"],
                [/\[[^\]]*\]/, "string"],
                [/\/(\d+|\[[^\]]+\])/, "number"],
                [/!/, "keyword"],
                [/[a-zA-Z_-][\w.-]*/, "attribute.value"],
            ],
            selectorname: [[/(\.|#(?=[^{])|%|@identifier|:)+/, "tag"]],
            selectorattribute: [
                { include: "@term" },
                [/\]/, { token: "delimiter.bracket", next: "@pop" }],
            ],
            term: [
                { include: "@comments" },
                [/(url-prefix|url)(\()/, ["attribute.value", { token: "delimiter.parenthesis", next: "@urldeclaration" }]],
                { include: "@functioninvocation" },
                { include: "@numbers" },
                { include: "@strings" },
                [/--@identifier/, "variable"],
                [/#[0-9a-fA-F]{3,8}\b/, "number.hex"],
                [/[a-zA-Z_-][\w-]*/, "attribute.value"],
            ],
            rulevalue: [
                { include: "@comments" },
                { include: "@strings" },
                { include: "@numbers" },
                { include: "@term" },
                [/!important\b/, "keyword"],
                [/;/, { token: "delimiter", next: "@pop" }],
                [/\}/, { token: "@rematch", next: "@pop" }],
            ],
            declarationbody: [
                { include: "@comments" },
                { include: "@strings" },
                { include: "@term" },
                [/;/, { token: "delimiter", next: "@pop" }],
            ],
            functioninvocation: [[/@identifier\(/, { token: "attribute.value", next: "@functionarguments" }]],
            functionarguments: [
                [/--@identifier/, "variable"],
                { include: "@term" },
                [/,/, "delimiter"],
                [/\)/, { token: "attribute.value", next: "@pop" }],
            ],
            urldeclaration: [
                { include: "@strings" },
                [/[^)\r\n]+/, "string"],
                [/\)/, { token: "delimiter.parenthesis", next: "@pop" }],
            ],
            import: [[/[@]import\b/, { token: "keyword", next: "@declarationbody" }]],
            numbers: [
                [/-?(\d*\.\d+|\d+)(%|px|em|rem|vh|vw|vmin|vmax|ch|ex|cm|mm|in|pt|pc|deg|rad|grad|turn|s|ms|fr)?/, "number"],
            ],
            strings: [
                [/"/, { token: "string", next: "@stringdouble" }],
                [/'/, { token: "string", next: "@stringsingle" }],
            ],
            stringdouble: [
                [/[^\\"]+/, "string"],
                [/\\./, "string.escape"],
                [/"/, { token: "string", next: "@pop" }],
            ],
            stringsingle: [
                [/[^\\']+/, "string"],
                [/\\./, "string.escape"],
                [/'/, { token: "string", next: "@pop" }],
            ],
            comments: [
                [/\/\*/, { token: "comment", next: "@comment" }],
            ],
            comment: [
                [/[^/*]+/, "comment"],
                [/\*\//, { token: "comment", next: "@pop" }],
                [/[/*]/, "comment"],
            ],
        },
    })
}
