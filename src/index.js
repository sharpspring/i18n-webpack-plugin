/*
  MIT License http://www.opensource.org/licenses/mit-license.php
  Author Tobias Koppers @sokra
*/
import ConstDependency from 'webpack/lib/dependencies/ConstDependency';
import NullFactory from 'webpack/lib/NullFactory';
import {
  JAVASCRIPT_MODULE_TYPE_AUTO,
  JAVASCRIPT_MODULE_TYPE_DYNAMIC,
  JAVASCRIPT_MODULE_TYPE_ESM,
} from 'webpack/lib/ModuleTypeConstants';
import MissingLocalizationError from './MissingLocalizationError';
import makeLocalizeFunction from './MakeLocalizeFunction';

const PLUGIN_NAME = 'I18nPlugin';

import setImmediate from 'setimmediate';

/**
 *
 * @param {object|function} localization
 * @param {object|string} Options object or obselete functionName string
 * @constructor
 */
class I18nPlugin {
  constructor(localization, options, failOnMissing) {
    // Backward-compatiblility
    if (typeof options === 'string') {
      options = {
        functionName: options,
      };
    }

    if (typeof failOnMissing !== 'undefined') {
      options.failOnMissing = failOnMissing;
    }

    this.options = options || {};
    this.localization = localization ? (typeof localization === 'function' ? localization : makeLocalizeFunction(localization, !!this.options.nested)) : null;
    this.functionName = this.options.functionName || '__';
    this.failOnMissing = !!this.options.failOnMissing;
    this.hideMessage = this.options.hideMessage || false;
  }

  apply(compiler) {
    const { localization, failOnMissing, hideMessage } = this;  
    const name = this.functionName;

    compiler.hooks.compilation.tap(PLUGIN_NAME, (compilation, { normalModuleFactory }) => {
      compilation.dependencyFactories.set(ConstDependency, new NullFactory());
      compilation.dependencyTemplates.set(ConstDependency, new ConstDependency.Template());

      const handler = (parser) => {
        parser.hooks.call.for(name).tap(PLUGIN_NAME, (expr) => {
          let param;
          let defaultValue;
          switch (expr.arguments.length) {
            case 2:
              param = parser.evaluateExpression(expr.arguments[1]);
              if (!param.isString()) return;
              param = param.string;
              defaultValue = parser.evaluateExpression(expr.arguments[0]);
              if (!defaultValue.isString()) return;
              defaultValue = defaultValue.string;
              break;
            case 1:
              param = parser.evaluateExpression(expr.arguments[0]);
              if (!param.isString()) return;
              defaultValue = param = param.string;
              break;
            default:
              return;
          }
          let result = localization ? localization(param) : defaultValue;

          if (typeof result === 'undefined') {
            let error = parser.state.module[__dirname];
            if (!error) {
              error = new MissingLocalizationError(parser.state.module, param, defaultValue);
              parser.state.module[__dirname] = error;

              if (failOnMissing) {
                parser.state.module.errors.push(error);
              } else if (!hideMessage) {
                parser.state.module.warnings.push(error);
              }
            } else if (!error.requests.includes(param)) {
              error.add(param, defaultValue);
            }
            result = defaultValue;
          }

          const dep = new ConstDependency(JSON.stringify(result), expr.range);
          dep.loc = expr.loc;
          parser.state.module.addPresentationalDependency(dep);
          return true;
        });
      };

      normalModuleFactory.hooks.parser.for(JAVASCRIPT_MODULE_TYPE_AUTO).tap(PLUGIN_NAME, handler);
      normalModuleFactory.hooks.parser.for(JAVASCRIPT_MODULE_TYPE_DYNAMIC).tap(PLUGIN_NAME, handler);
      normalModuleFactory.hooks.parser.for(JAVASCRIPT_MODULE_TYPE_ESM).tap(PLUGIN_NAME, handler);
    });
  }
}

export default I18nPlugin;
