import type ts from 'typescript';

/**
 * Raw, unparsed `tsconfig.json` file format.
 */
export interface TsConfigFile {
  /**
   * Path to base configuration file to inherit from (requires TypeScript
   * version 2.1 or later), or array of base files, with the rightmost files
   * having the greater priority (requires TypeScript version 5.0 or later).
   */
  extends?: string;

  buildOptions?: ts.BuildOptions;

  /**
   * Enable Compile-on-Save for this project.
   */
  compileOnSave?: boolean;

  /**
   * Instructs the TypeScript compiler how to compile .ts files.
   */
  compilerOptions?: ts.CompilerOptions;

  /**
   * If no 'files' or 'include' property is present in a tsconfig.json, the
   * compiler defaults to including all files in the containing directory and
   * subdirectories except those specified by 'exclude'.
   *
   * When a 'files' property is specified, only those files and those specified
   * by 'include' are included.
   */
  files?: string[];

  /**
   * Specifies a list of glob patterns that match files to be included in
   * compilation. If no 'files' or 'include' property is present in a
   * tsconfig.json, the compiler defaults to including all files in the
   * containing directory and subdirectories except those specified by
   * 'exclude'. Requires TypeScript version 2.0 or later.
   */
  include?: string[];

  /**
   * Specifies a list of files to be excluded from compilation.
   * The 'exclude' property only affects the files included via the 'include'
   * property and not the 'files' property. Glob patterns require TypeScript
   * version 2.0 or later.
   */
  exclude?: string[];

  /**
   * Referenced projects. Requires TypeScript version 3.0 or later.
   */
  references?: ts.ProjectReference[];

  /**
   * ts-node options.  See also: https://typestrong.org/ts-node/docs/configuration
   *
   * ts-node offers TypeScript execution and REPL for node.js, with source map support.
   */
  'ts-node'?: unknown;

  /**
   * Auto type (.d.ts) acquisition options for this project. Requires TypeScript
   * version 2.1 or later.
   */
  typeAcquisition?: {
    /**
     * Enable auto type acquisition.
     */
    enable?: boolean;

    /**
     * Specifies a list of type declarations to be included in auto type
     * acquisition. Ex. ["jquery", "lodash"]
     */
    include?: unknown;

    /**
     * Specifies a list of type declarations to be excluded from auto typ
     * acquisition. Ex. ["jquery", "lodash"]
     */
    exclude?: unknown;
  };

  /**
   * Settings for the watch mode in TypeScript.
   */
  watchOptions?: ts.WatchOptions;
}
