import { Modal, type ModalProps } from "antd";
import classNames from "classnames";
import type { ReactNode } from "react";
import { PrimaryButton } from "@/components/PrimaryButton";

function TaskNoticeSuccessIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      xmlnsXlink="http://www.w3.org/1999/xlink"
      fill="none"
      version="1.1"
      width="20"
      height="20"
      viewBox="0 0 20 20"
    >
      <path
        d="M9.75,18.5C14.582492,18.5,18.5,14.582492,18.5,9.75C18.5,4.9175086,14.582492,1,9.75,1C4.9175086,1,1,4.9175086,1,9.75C1,14.582492,4.9175086,18.5,9.75,18.5ZM5.375,10.0081253C5.375,10.0081253,6.2581253,9.125,6.2581253,9.125C6.2581253,9.125,8.5,11.36625,8.5,11.36625C8.5,11.36625,13.240625,6.625,13.240625,6.625C13.240625,6.625,14.125,7.5093751,14.125,7.5093751C14.125,7.5093751,8.5,13.13375,8.5,13.13375C8.5,13.13375,5.375,10.0081253,5.375,10.0081253Z"
        fill="#52C41A"
        fillOpacity="1"
      />
    </svg>
  );
}

function TaskNoticeErrorIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      xmlnsXlink="http://www.w3.org/1999/xlink"
      fill="none"
      version="1.1"
      width="20"
      height="20"
      viewBox="0 0 20 20"
    >
      <path
        d="M19.000002,10.0000038C19.000004,5.0294409,14.970567,1.0000015208932,10.0000038,1.0000000000014115C5.0294409,0.9999972461835,1.0000015208932,5.0294352,1.0000000000014115,9.9999981C0.9999972461835,14.970562,5.0294352,19,9.9999981,19.000002C14.970562,19.000004,19,14.970567,19.000002,10.0000038ZM7.0054517,6.0754066C7.0054517,6.0754066,10.0000162,9.08811,10.0000162,9.08811C10.0000162,9.08811,12.99458,6.0754066,12.99458,6.0754066C12.99458,6.0754066,13.906459,6.9817958,13.906459,6.9817958C13.906459,6.9817958,10.9064207,10.0000048,10.9064207,10.0000048C10.9064207,10.0000048,13.906447,13.018201,13.906447,13.018201C13.906447,13.018201,12.994569,13.92459,12.994569,13.92459C12.994569,13.92459,10.0000153,10.9118996,10.0000153,10.9118996C10.0000153,10.9118996,7.0054636,13.92459,7.0054636,13.92459C7.0054636,13.92459,6.0935845,13.0182,6.0935845,13.0182C6.0935845,13.0182,9.0936117,10.0000048,9.0936117,10.0000048C9.0936117,10.0000048,6.0935736,6.9817953,6.0935736,6.9817953C6.0935736,6.9817953,7.0054517,6.0754066,7.0054517,6.0754066Z"
        fill="#F65159"
        fillOpacity="1"
      />
    </svg>
  );
}

export interface TaskNoticeModalProps extends Omit<
  ModalProps,
  "children" | "footer" | "title" | "onOk"
> {
  actionLoading?: boolean;
  actionText: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  status?: "success" | "error";
  onAction: () => void | Promise<void>;
  title: ReactNode;
}

export function TaskNoticeModal({
  actionLoading = false,
  actionText,
  description,
  icon,
  className,
  onAction,
  onCancel,
  status = "success",
  title,
  width = 400,
  ...props
}: TaskNoticeModalProps) {
  const resolvedIcon =
    icon ?? (status === "error" ? <TaskNoticeErrorIcon /> : <TaskNoticeSuccessIcon />);

  return (
    <Modal
      {...props}
      centered
      width={width}
      title={null}
      footer={null}
      maskClosable={false}
      styles={{ mask: { backgroundColor: "rgba(0,0,0,0.5)" }, ...props.styles }}
      className={classNames("zxd-task-notice-modal", className)}
      onCancel={onCancel}
    >
      <div className="flex items-start gap-2">
        <span
          aria-hidden
          className="mt-[1px] flex h-5 w-5 shrink-0 items-center justify-center"
        >
          {resolvedIcon}
        </span>
        <div className="min-w-0 flex-1">
          <div className="pr-6 text-base font-normal leading-6 text-[#181e29]">
            {title}
          </div>
          {description ? (
            <div className="mt-2 text-sm font-normal  text-[rgba(0,0,0,0.6)]">
              {description}
            </div>
          ) : null}
          <div
            className={classNames(
              "flex justify-end",
              description ? "mt-5" : "mt-8",
            )}
          >
            <PrimaryButton
              className="!h-8 !w-[108px] !p-0"
              loading={actionLoading}
              onClick={onAction}
            >
              {actionText}
            </PrimaryButton>
          </div>
        </div>
      </div>
    </Modal>
  );
}
